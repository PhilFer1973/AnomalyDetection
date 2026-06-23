from __future__ import annotations

from decimal import Decimal
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.services.learning_service import LearningService
from app.utils.periods import add_period_months


class AnalyticalReviewService:
    """Builds current, prior-period and prior-year GL account analysis."""

    def summarize(self, db: Session, entity_code: str, nominal_period: str, gl_account_code: str) -> dict[str, object]:
        prior_period = add_period_months(nominal_period, -1)
        same_period_last_year = add_period_months(nominal_period, -12)
        totals = {
            period: self._period_total(db, entity_code, period, gl_account_code)
            for period in [nominal_period, prior_period, same_period_last_year]
        }
        current = totals[nominal_period]
        prior = totals[prior_period]
        prior_year = totals[same_period_last_year]
        summary = {
            "entity_code": entity_code,
            "nominal_period": nominal_period,
            "gl_account_code": gl_account_code,
            "prior_period": prior_period,
            "same_period_last_year": same_period_last_year,
            "current_period_total": current,
            "prior_period_total": prior,
            "same_period_last_year_total": prior_year,
            "movement_vs_prior": current - prior,
            "movement_vs_prior_pct": self._movement_pct(current, prior),
            "movement_vs_last_year": current - prior_year,
            "movement_vs_last_year_pct": self._movement_pct(current, prior_year),
        }
        self._record_session(db, summary)
        db.commit()
        return summary

    def postings(self, db: Session, entity_code: str, nominal_period: str, gl_account_code: str) -> list[dict[str, Any]]:
        rows = db.execute(
            text(
                """
                select
                    g.*,
                    exists (
                        select 1
                        from anomaly_result a
                        where a.gl_line_id = g.id
                            and a.status in ('Open', 'Pending')
                    ) as has_open_engine_flag
                from gl_line g
                where g.entity_code = :entity_code
                    and g.nominal_period = :nominal_period
                    and g.gl_account_code = :gl_account_code
                    and g.is_active_version = true
                order by g.journal_date, g.journal_number, g.journal_line_number
                """
            ),
            {
                "entity_code": entity_code,
                "nominal_period": nominal_period,
                "gl_account_code": gl_account_code,
            },
        ).mappings()
        return [dict(row) for row in rows]

    def accounts(self, db: Session, entity_code: str | None = None) -> list[dict[str, Any]]:
        clauses = ["is_active_version = true"]
        params: dict[str, object] = {}
        if entity_code:
            clauses.append("entity_code = :entity_code")
            params["entity_code"] = entity_code

        rows = db.execute(
            text(
                f"""
                select distinct
                    gl_account_code,
                    gl_account_name
                from gl_line
                where {" and ".join(clauses)}
                order by gl_account_code
                """
            ),
            params,
        ).mappings()
        return [dict(row) for row in rows]

    def create_manual_flag(self, db: Session, payload: dict[str, Any]) -> dict[str, object]:
        gl_line = db.execute(
            text(
                """
                select id, entity_code, nominal_period, gl_account_code
                from gl_line
                where id = :gl_line_id
                """
            ),
            {"gl_line_id": payload["gl_line_id"]},
        ).mappings().first()
        if gl_line is None:
            return {"status": "not_found", "gl_line_id": payload["gl_line_id"]}

        manual_flag_id = db.execute(
            text(
                """
                insert into manual_review_flag (
                    gl_line_id,
                    entity_code,
                    nominal_period,
                    gl_account_code,
                    flag_category,
                    flag_reason,
                    action_taken
                )
                values (
                    :gl_line_id,
                    :entity_code,
                    :nominal_period,
                    :gl_account_code,
                    :flag_category,
                    :flag_reason,
                    :action_taken
                )
                returning id
                """
            ),
            {
                "gl_line_id": payload["gl_line_id"],
                "entity_code": gl_line["entity_code"],
                "nominal_period": gl_line["nominal_period"],
                "gl_account_code": gl_line["gl_account_code"],
                "flag_category": payload["flag_category"],
                "flag_reason": payload["flag_reason"],
                "action_taken": payload["action_taken"],
            },
        ).scalar_one()
        LearningService().create_from_manual_flag(db, str(manual_flag_id), payload["flag_category"], gl_line["gl_account_code"])
        db.commit()
        return {"status": "created", "manual_flag_id": str(manual_flag_id)}

    def _period_total(self, db: Session, entity_code: str, nominal_period: str, gl_account_code: str) -> Decimal:
        total = db.execute(
            text(
                """
                select coalesce(sum(signed_amount), 0) as total
                from gl_line
                where entity_code = :entity_code
                    and nominal_period = :nominal_period
                    and gl_account_code = :gl_account_code
                    and is_active_version = true
                """
            ),
            {
                "entity_code": entity_code,
                "nominal_period": nominal_period,
                "gl_account_code": gl_account_code,
            },
        ).scalar_one()
        return Decimal(str(total))

    def _movement_pct(self, current: Decimal, comparator: Decimal) -> Decimal | None:
        if comparator == 0:
            return None
        return (current - comparator) / abs(comparator)

    def _record_session(self, db: Session, summary: dict[str, Any]) -> None:
        db.execute(
            text(
                """
                insert into analytical_review_session (
                    entity_code,
                    nominal_period,
                    gl_account_code,
                    prior_period,
                    same_period_last_year,
                    current_period_total,
                    prior_period_total,
                    same_period_last_year_total,
                    movement_vs_prior,
                    movement_vs_prior_pct,
                    movement_vs_last_year,
                    movement_vs_last_year_pct
                )
                values (
                    :entity_code,
                    :nominal_period,
                    :gl_account_code,
                    :prior_period,
                    :same_period_last_year,
                    :current_period_total,
                    :prior_period_total,
                    :same_period_last_year_total,
                    :movement_vs_prior,
                    :movement_vs_prior_pct,
                    :movement_vs_last_year,
                    :movement_vs_last_year_pct
                )
                """
            ),
            summary,
        )
