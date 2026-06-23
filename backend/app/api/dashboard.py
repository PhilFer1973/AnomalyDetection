from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)) -> dict[str, object]:
    row = db.execute(
        text(
            """
            select
                count(*) filter (where a.status = 'Open') as open_exceptions,
                count(*) filter (where d.outcome in (
                    'Genuine error - correction needed',
                    'Policy or tax issue',
                    'Duplicate or reversal issue',
                    'Insufficient support or explanation'
                )) as confirmed_issues,
                (select count(*) from manual_review_flag) as items_found_manually,
                count(*) filter (where d.action_taken = 'Accepted as immaterial - logged') as accepted_as_immaterial_logged
            from anomaly_result a
            left join gl_line g on g.id = a.gl_line_id
            left join review_decision d on d.anomaly_result_id = a.id
            where g.is_active_version = true
                and g.present_in_latest_extract = true
            """
        )
    ).mappings().first()
    return {
        "open_exceptions": int(row["open_exceptions"] or 0),
        "confirmed_issues": int(row["confirmed_issues"] or 0),
        "items_found_manually": int(row["items_found_manually"] or 0),
        "accepted_as_immaterial_logged": int(row["accepted_as_immaterial_logged"] or 0),
    }


@router.get("/trends")
def get_dashboard_trends(db: Session = Depends(get_db)) -> dict[str, list[dict[str, object]]]:
    return {
        "open_exceptions_by_month": _rows(
            db,
            """
            select g.nominal_period, count(*) as open_exceptions
            from anomaly_result a
            join gl_line g on g.id = a.gl_line_id
            where a.status = 'Open'
                and g.is_active_version = true
                and g.present_in_latest_extract = true
            group by g.nominal_period
            order by min(g.period_start_date)
            """,
        ),
        "confirmed_issues_by_month": _rows(
            db,
            """
            select g.nominal_period, count(*) as confirmed_issues
            from review_decision d
            join gl_line g on g.id = d.gl_line_id
            where d.outcome in (
                'Genuine error - correction needed',
                'Policy or tax issue',
                'Duplicate or reversal issue',
                'Insufficient support or explanation'
            )
            group by g.nominal_period
            order by min(g.period_start_date)
            """,
        ),
        "rule_firing_trend": _rows(
            db,
            """
            select r.rule_name, count(*) as item_count
            from anomaly_result a
            left join anomaly_rule r on r.id = a.rule_id
            join gl_line g on g.id = a.gl_line_id
            where a.status = 'Open'
                and g.is_active_version = true
                and g.present_in_latest_extract = true
            group by r.rule_name
            order by item_count desc
            """,
        ),
        "detection_quality_trend": _rows(
            db,
            """
            select d.outcome, count(*) as item_count
            from review_decision d
            group by d.outcome
            order by item_count desc
            """,
        ),
    }


def _rows(db: Session, sql: str) -> list[dict[str, object]]:
    return [dict(row) for row in db.execute(text(sql)).mappings()]
