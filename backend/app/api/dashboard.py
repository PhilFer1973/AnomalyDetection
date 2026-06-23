from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/latest-context")
def get_latest_context(db: Session = Depends(get_db)) -> dict[str, object]:
    latest_period = db.execute(
        text(
            """
            select nominal_period, period_start_date
            from gl_line
            where is_active_version = true
                and present_in_latest_extract = true
            order by period_start_date desc
            limit 1
            """
        )
    ).mappings().first()

    latest_entity = None
    if latest_period:
        latest_entity = db.execute(
            text(
                """
                select entity_code
                from gl_line
                where is_active_version = true
                    and present_in_latest_extract = true
                    and nominal_period = :nominal_period
                group by entity_code
                order by entity_code
                limit 1
                """
            ),
            {"nominal_period": latest_period["nominal_period"]},
        ).scalar_one_or_none()

    latest_upload = db.execute(
        text(
            """
            select id, file_name, uploaded_at
            from upload_batch
            where status = 'ingested'
            order by uploaded_at desc
            limit 1
            """
        )
    ).mappings().first()

    return {
        "latest_nominal_period": latest_period["nominal_period"] if latest_period else None,
        "latest_period_start_date": latest_period["period_start_date"] if latest_period else None,
        "latest_entity_code": latest_entity,
        "latest_upload_id": str(latest_upload["id"]) if latest_upload else None,
        "latest_upload_file_name": latest_upload["file_name"] if latest_upload else None,
    }


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)) -> dict[str, object]:
    row = db.execute(
        text(
            """
            with latest_period as (
                select nominal_period, period_start_date
                from gl_line
                where is_active_version = true
                    and present_in_latest_extract = true
                order by period_start_date desc
                limit 1
            )
            select
                lp.nominal_period as latest_nominal_period,
                count(a.id) filter (where a.status = 'Open') as open_exceptions,
                count(d.id) filter (where d.outcome in (
                    'Genuine error - correction needed',
                    'Policy or tax issue',
                    'Duplicate or reversal issue',
                    'Insufficient support or explanation'
                )) as confirmed_issues,
                (
                    select count(*)
                    from manual_review_flag m
                    where m.nominal_period = lp.nominal_period
                ) as items_found_manually,
                count(d.id) filter (where d.action_taken = 'Accepted as immaterial - logged') as accepted_as_immaterial_logged
            from latest_period lp
            left join gl_line g on g.period_start_date = lp.period_start_date
                and g.is_active_version = true
                and g.present_in_latest_extract = true
            left join anomaly_result a on a.gl_line_id = g.id
            left join review_decision d on d.anomaly_result_id = a.id
            group by lp.nominal_period
            """
        )
    ).mappings().first()
    return {
        "latest_nominal_period": row["latest_nominal_period"] if row else None,
        "open_exceptions": int(row["open_exceptions"] or 0) if row else 0,
        "confirmed_issues": int(row["confirmed_issues"] or 0) if row else 0,
        "items_found_manually": int(row["items_found_manually"] or 0) if row else 0,
        "accepted_as_immaterial_logged": int(row["accepted_as_immaterial_logged"] or 0) if row else 0,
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
            with latest_period as (
                select period_start_date
                from gl_line
                where is_active_version = true
                    and present_in_latest_extract = true
                order by period_start_date desc
                limit 1
            )
            select r.rule_name, count(*) as item_count
            from anomaly_result a
            left join anomaly_rule r on r.id = a.rule_id
            join gl_line g on g.id = a.gl_line_id
            join latest_period lp on lp.period_start_date = g.period_start_date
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
            with latest_period as (
                select period_start_date
                from gl_line
                where is_active_version = true
                    and present_in_latest_extract = true
                order by period_start_date desc
                limit 1
            )
            select d.outcome, count(*) as item_count
            from review_decision d
            join gl_line g on g.id = d.gl_line_id
            join latest_period lp on lp.period_start_date = g.period_start_date
            group by d.outcome
            order by item_count desc
            """,
        ),
    }


def _rows(db: Session, sql: str) -> list[dict[str, object]]:
    return [dict(row) for row in db.execute(text(sql)).mappings()]
