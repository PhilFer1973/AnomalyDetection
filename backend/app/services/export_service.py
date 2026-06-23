from __future__ import annotations

import json
from datetime import date, datetime
from io import BytesIO
from typing import Any

import pandas as pd
from sqlalchemy import text
from sqlalchemy.orm import Session


class ExportService:
    """Builds the Excel control/review pack."""

    def build_review_pack(self, db: Session) -> bytes:
        sheets = {
            "Open Anomalies": self._rows(
                db,
                """
                select
                    a.id as anomaly_id,
                    a.anomaly_category,
                    a.risk_score,
                    a.risk_level,
                    a.reason,
                    a.suggested_action,
                    g.entity_code,
                    g.nominal_period,
                    g.gl_account_code,
                    g.gl_account_name,
                    g.signed_amount,
                    g.supplier_name,
                    g.customer_name,
                    g.narrative
                from anomaly_result a
                join gl_line g on g.id = a.gl_line_id
                where a.status = 'Open'
                    and g.is_active_version = true
                    and g.present_in_latest_extract = true
                order by a.risk_score desc, a.created_at
                """,
            ),
            "Reviewed Anomalies": self._rows(
                db,
                """
                select
                    a.id as anomaly_id,
                    a.anomaly_category,
                    a.risk_score,
                    a.risk_level,
                    a.status,
                    g.entity_code,
                    g.nominal_period,
                    g.gl_account_code,
                    g.signed_amount,
                    g.narrative
                from anomaly_result a
                join gl_line g on g.id = a.gl_line_id
                where a.status <> 'Open'
                order by a.created_at
                """,
            ),
            "Review Decisions": self._rows(db, "select * from review_decision order by reviewed_at"),
            "Manual Flags": self._rows(db, "select * from manual_review_flag order by created_at"),
            "Rule List": self._rows(db, "select * from anomaly_rule order by rule_category, rule_name"),
            "Ingestion Comparison": self._rows(
                db,
                """
                select
                    upload_batch_id,
                    comparison_status,
                    count(*) as line_count
                from ingestion_comparison
                group by upload_batch_id, comparison_status
                order by upload_batch_id, comparison_status
                """,
            ),
            "Dashboard Summary": self._dashboard_summary(db),
        }

        output = BytesIO()
        with pd.ExcelWriter(output, engine="xlsxwriter") as writer:
            for sheet_name, rows in sheets.items():
                frame = self._excel_safe_frame(rows)
                frame.to_excel(writer, sheet_name=sheet_name[:31], index=False)
                worksheet = writer.sheets[sheet_name[:31]]
                worksheet.freeze_panes(1, 0)
                for index, column in enumerate(frame.columns):
                    width = min(max(len(str(column)) + 2, 12), 45)
                    worksheet.set_column(index, index, width)
        return output.getvalue()

    def _rows(self, db: Session, sql: str) -> list[dict[str, object]]:
        return [dict(row) for row in db.execute(text(sql)).mappings()]

    def _excel_safe_frame(self, rows: list[dict[str, object]]) -> pd.DataFrame:
        return pd.DataFrame(
            [
                {column: self._excel_safe_value(value) for column, value in row.items()}
                for row in rows
            ]
        )

    def _excel_safe_value(self, value: Any) -> Any:
        if isinstance(value, datetime):
            return value.isoformat()
        if isinstance(value, date):
            return value.isoformat()
        if isinstance(value, (dict, list)):
            return json.dumps(value, default=str)
        return value

    def _dashboard_summary(self, db: Session) -> list[dict[str, object]]:
        row = db.execute(
            text(
                """
                select
                    count(*) filter (where a.status = 'Open') as open_exceptions,
                    count(*) filter (where a.status = 'Pending') as pending_items,
                    count(*) filter (where a.status = 'Closed') as closed_items,
                    (select count(*) from manual_review_flag) as items_found_manually,
                    (select count(*) from learning_signal where active = true) as active_learning_signals
                from anomaly_result a
                left join gl_line g on g.id = a.gl_line_id
                where g.is_active_version = true
                    and g.present_in_latest_extract = true
                """
            )
        ).mappings().first()
        return [dict(row)] if row else []
