from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session


@dataclass(frozen=True)
class AnomalyFinding:
    gl_line_id: str
    rule_type: str
    category: str
    risk_score: int
    risk_level: str
    reason: str
    suggested_action: str
    evidence_json: dict[str, Any] = field(default_factory=dict)


RULE_METADATA = {
    "wrong_gl_account": ("Wrong GL account", "Coding quality"),
    "pl_category_mismatch": ("P&L category mismatch", "Coding quality"),
    "vat_client_entertaining": ("VAT/client entertaining", "Tax and policy"),
    "tax_disallowables": ("Tax disallowables", "Tax and policy"),
    "unusual_amount": ("Unusual amount", "Value review"),
    "duplicate_posting": ("Duplicate posting", "Duplicate or reversal"),
    "vague_description": ("Vague description", "Support quality"),
    "period_end_manual_journal": ("Manual journal to control account", "Manual journal review"),
    "dormant_account": ("Dormant account", "Account governance"),
    "capex_to_expense": ("Capex-to-expense", "Capitalisation review"),
    "prepayment_accrual_candidate": ("Prepayment/accrual candidate", "Cut-off review"),
    "supplier_account_relationship": ("Supplier/account relationship mismatch", "Supplier relationship review"),
    "narrative_account_mismatch": ("Narrative/account mismatch", "Coding quality"),
}


class AnomalyEngine:
    """Layered, explainable finance-control anomaly engine."""

    def risk_level(self, score: int) -> str:
        if score >= 70:
            return "High"
        if score >= 40:
            return "Medium"
        return "Low"

    def evaluate_row(self, row: dict[str, Any], context: dict[str, Any] | None = None) -> list[AnomalyFinding]:
        context = context or {}
        findings: list[AnomalyFinding] = []
        narrative = str(row.get("narrative") or "").lower()
        account_code = str(row.get("gl_account_code") or "")
        account_name = str(row.get("gl_account_name") or "")
        source_system = str(row.get("source_system") or "")
        tax_code = str(row.get("tax_code") or "")
        supplier_code = str(row.get("supplier_code") or "")
        invoice_number = str(row.get("invoice_number") or "")
        signed_amount = float(row.get("signed_amount") or 0)
        debit_amount = float(row.get("debit_amount") or 0)
        posting_date = self._date_from_value(row.get("journal_date"))

        def add(rule_type: str, score: int, reason: str, suggested_action: str, evidence: dict[str, Any]) -> None:
            adjusted_score = self._apply_learning_adjustment(score, rule_type, context)
            findings.append(
                AnomalyFinding(
                    gl_line_id=str(row["id"]),
                    rule_type=rule_type,
                    category=RULE_METADATA[rule_type][0],
                    risk_score=adjusted_score,
                    risk_level=self.risk_level(adjusted_score),
                    reason=reason,
                    suggested_action=suggested_action,
                    evidence_json=evidence,
                )
            )

        if self._narrative_indicates_travel(narrative) and account_code != "7000":
            add(
                "narrative_account_mismatch",
                75,
                "The narrative indicates travel, but the posting is not coded to Travel. Review the GL coding.",
                "Check whether this should be posted to Travel.",
                {"narrative": row.get("narrative"), "expected_gl_account": "7000", "actual_gl_account": account_code},
            )

        if any(word in narrative for word in ["client dinner", "client entertaining"]) and account_code == "7010":
            add(
                "pl_category_mismatch",
                70,
                "The narrative suggests client entertaining, but the line is posted to Subsistence.",
                "Review the P&L category and any related tax treatment.",
                {"narrative": row.get("narrative"), "actual_gl_account": account_code},
            )

        if account_code == "7020" and tax_code == "VAT20":
            add(
                "vat_client_entertaining",
                85,
                "Client entertaining has recoverable VAT coded. Review whether the VAT treatment is appropriate.",
                "Review VAT treatment for client entertaining.",
                {"tax_code": tax_code, "gl_account_code": account_code},
            )

        if not tax_code and source_system in {"AP", "AR"}:
            add(
                "tax_disallowables",
                55,
                "The posting is from AP or AR but has no tax code. Review whether the tax coding is complete.",
                "Check the tax code before accepting the posting.",
                {"source_system": source_system},
            )

        if account_code == "6100" and tax_code == "VAT20":
            add(
                "tax_disallowables",
                65,
                "Payroll is carrying a recoverable VAT tax code, which is unusual for this account.",
                "Check whether the tax code is correct for payroll.",
                {"tax_code": tax_code, "gl_account_code": account_code},
            )

        if abs(signed_amount) >= float(context.get("large_amount_threshold", 50000)):
            add(
                "unusual_amount",
                70,
                "The posting value is unusually large for routine review and should be checked.",
                "Review the amount against invoice or supporting documentation.",
                {"signed_amount": signed_amount, "threshold": context.get("large_amount_threshold", 50000)},
            )

        duplicate_key = (supplier_code, invoice_number, round(abs(signed_amount), 2))
        if invoice_number and context.get("duplicate_counts", {}).get(duplicate_key, 0) > 1:
            add(
                "duplicate_posting",
                80,
                "The same supplier invoice and amount appears more than once. Review for duplicate posting.",
                "Check whether this is a duplicate invoice or valid split posting.",
                {"supplier_code": supplier_code, "invoice_number": invoice_number, "signed_amount": signed_amount},
            )

        if narrative.strip() in {"misc", "journal", "adjustment", "manual journal"} or len(narrative.strip()) < 6:
            add(
                "vague_description",
                55,
                "The narrative is too vague to explain the posting clearly.",
                "Request a clearer explanation or supporting detail.",
                {"narrative": row.get("narrative")},
            )

        if source_system == "Manual Journal" and "control" in account_name.lower():
            add(
                "period_end_manual_journal",
                75,
                "Manual journal has been posted directly to a control account. Review whether this should have been posted through the relevant subledger or approved control-account process.",
                "Check approval and whether the posting bypassed the normal control-account process.",
                {"gl_account_code": account_code, "gl_account_name": account_name, "journal_date": posting_date.isoformat() if posting_date else None},
            )

        if account_code == "7999" or "dormant" in account_name.lower():
            add(
                "dormant_account",
                75,
                "The posting is coded to a dormant or legacy account.",
                "Review whether this account should still be used.",
                {"gl_account_code": account_code, "gl_account_name": account_name},
            )

        if any(word in narrative for word in ["laptop", "server", "furniture", "monitor"]) and account_code == "7500":
            add(
                "capex_to_expense",
                80,
                "The narrative suggests a capital item, but the line is posted to repairs and maintenance.",
                "Review whether the item should be capitalised.",
                {"narrative": row.get("narrative"), "gl_account_code": account_code},
            )

        if account_code == "7300" and any(word in narrative for word in ["annual", "upfront", "12 months"]) and debit_amount >= 5000:
            add(
                "prepayment_accrual_candidate",
                65,
                "Annual or upfront software cost may need prepayment review rather than being fully expensed.",
                "Check whether a prepayment should be recorded.",
                {"narrative": row.get("narrative"), "debit_amount": debit_amount},
            )

        usual_account = context.get("supplier_usual_accounts", {}).get(supplier_code)
        if supplier_code and usual_account and usual_account != account_code:
            add(
                "supplier_account_relationship",
                70,
                "Supplier normally posts to a different GL account. Review whether this coding is correct.",
                "Compare this posting to the supplier's usual account coding.",
                {"supplier_code": supplier_code, "usual_gl_account": usual_account, "actual_gl_account": account_code},
            )

        return findings

    def run_for_upload(self, db: Session, upload_id: str | None = None) -> list[AnomalyFinding]:
        rules = self._active_rules(db)
        rows = self._gl_rows(db, upload_id)
        context = {
            "duplicate_counts": self._duplicate_counts(rows),
            "supplier_usual_accounts": self._supplier_usual_accounts(db),
            "learning_adjustments": self._learning_adjustments(db),
            "large_amount_threshold": 50000,
        }
        findings = [
            finding
            for row in rows
            for finding in self.evaluate_row(row, context)
            if finding.rule_type in rules
        ]

        if upload_id:
            db.execute(
                text("delete from anomaly_result where upload_batch_id = :upload_id and status = 'Open'"),
                {"upload_id": upload_id},
            )

        if findings:
            db.execute(
                text(
                    """
                    insert into anomaly_result (
                        gl_line_id,
                        upload_batch_id,
                        rule_id,
                        anomaly_category,
                        risk_score,
                        risk_level,
                        reason,
                        evidence_json,
                        suggested_action,
                        status
                    )
                    values (
                        :gl_line_id,
                        :upload_batch_id,
                        :rule_id,
                        :anomaly_category,
                        :risk_score,
                        :risk_level,
                        :reason,
                        cast(:evidence_json as jsonb),
                        :suggested_action,
                        'Open'
                    )
                    """
                ),
                [
                    {
                        "gl_line_id": finding.gl_line_id,
                        "upload_batch_id": upload_id,
                        "rule_id": rules[finding.rule_type],
                        "anomaly_category": finding.category,
                        "risk_score": finding.risk_score,
                        "risk_level": finding.risk_level,
                        "reason": finding.reason,
                        "evidence_json": json.dumps(finding.evidence_json, default=str),
                        "suggested_action": finding.suggested_action,
                    }
                    for finding in findings
                ],
            )
        db.commit()
        return findings

    def _gl_rows(self, db: Session, upload_id: str | None) -> list[dict[str, Any]]:
        where_clause = "where is_active_version = true and present_in_latest_extract = true"
        params: dict[str, Any] = {}
        if upload_id:
            where_clause += " and upload_batch_id = :upload_id"
            params["upload_id"] = upload_id
        return [
            dict(row)
            for row in db.execute(
                text(
                    f"""
                    select *
                    from gl_line
                    {where_clause}
                    """
                ),
                params,
            ).mappings()
        ]

    def _active_rules(self, db: Session) -> dict[str, str]:
        return {
            row["rule_type"]: str(row["id"])
            for row in db.execute(
                text("select id, rule_type from anomaly_rule where active = true")
            ).mappings()
        }

    def _supplier_usual_accounts(self, db: Session) -> dict[str, str]:
        rows = db.execute(
            text(
                """
                select supplier_code, gl_account_code, count(*) as line_count
                from gl_line
                where supplier_code is not null
                    and supplier_code <> ''
                    and is_active_version = true
                group by supplier_code, gl_account_code
                """
            )
        ).mappings()
        by_supplier: dict[str, tuple[str, int]] = {}
        for row in rows:
            supplier = row["supplier_code"]
            count = int(row["line_count"])
            if supplier not in by_supplier or count > by_supplier[supplier][1]:
                by_supplier[supplier] = (row["gl_account_code"], count)
        return {supplier: account for supplier, (account, count) in by_supplier.items() if count >= 5}

    def _learning_adjustments(self, db: Session) -> dict[str, int]:
        rows = db.execute(
            text(
                """
                select feature_value, sum(score_adjustment) as adjustment
                from learning_signal
                where active = true
                    and feature_key = 'rule_type'
                group by feature_value
                """
            )
        ).mappings()
        return {row["feature_value"]: int(row["adjustment"] or 0) for row in rows}

    def _duplicate_counts(self, rows: list[dict[str, Any]]) -> dict[tuple[str, str, float], int]:
        counts: dict[tuple[str, str, float], int] = {}
        for row in rows:
            supplier_code = str(row.get("supplier_code") or "")
            invoice_number = str(row.get("invoice_number") or "")
            if not supplier_code or not invoice_number:
                continue
            key = (supplier_code, invoice_number, round(abs(float(row.get("signed_amount") or 0)), 2))
            counts[key] = counts.get(key, 0) + 1
        return counts

    def _apply_learning_adjustment(self, score: int, rule_type: str, context: dict[str, Any]) -> int:
        adjustment = context.get("learning_adjustments", {}).get(rule_type, 0)
        return max(0, min(100, score + adjustment))

    def _is_period_end(self, value: date) -> bool:
        return (value.replace(day=28) - value).days <= 3 or value.day >= 28

    def _narrative_indicates_travel(self, narrative: str) -> bool:
        travel_phrases = ["train fare", "train ticket", "rail fare", "rail ticket", "flight", "taxi", "airfare", "travel"]
        if any(phrase in narrative for phrase in travel_phrases):
            return True
        return bool(re.search(r"\b(train|rail|flight|taxi)\b", narrative))

    def _date_from_value(self, value: Any) -> date | None:
        if value is None:
            return None
        if isinstance(value, datetime):
            return value.date()
        if isinstance(value, date):
            return value
        return datetime.fromisoformat(str(value)).date()
