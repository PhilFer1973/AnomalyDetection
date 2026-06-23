from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.review import ReviewDecisionRequest
from app.services.review_service import ReviewService


router = APIRouter(tags=["review"])

QUEUE_SELECT = """
    select
        a.id as anomaly_id,
        a.anomaly_category,
        a.risk_score,
        a.risk_level,
        a.reason,
        a.suggested_action,
        a.status,
        g.entity_code,
        g.nominal_period,
        g.journal_number,
        g.journal_line_number,
        g.journal_date,
        g.source_system,
        g.posting_type,
        g.user_id,
        g.gl_account_code,
        g.gl_account_name,
        g.cost_centre,
        g.project_code,
        g.supplier_name,
        g.customer_name,
        g.invoice_number,
        g.tax_code,
        g.debit_amount,
        g.credit_amount,
        g.signed_amount,
        g.vat_amount,
        g.gross_amount,
        g.attachment_indicator,
        g.narrative
    from anomaly_result a
    join gl_line g on g.id = a.gl_line_id
"""


@router.get("/review-queue")
def get_review_queue(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    risk_level: str | None = None,
    category: str | None = None,
    entity: str | None = None,
    period: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    where_sql, params = _queue_filters(
        risk_level=risk_level,
        category=category,
        entity=entity,
        period=period,
        status=status,
    )
    params = {**params, "limit": limit, "offset": offset}

    rows = db.execute(
        text(
            f"""
            {QUEUE_SELECT}
            {where_sql}
            order by a.risk_score desc, a.created_at
            limit :limit offset :offset
            """
        ),
        params,
    ).mappings()
    total = db.execute(
        text(
            f"""
            select count(*)
            from anomaly_result a
            join gl_line g on g.id = a.gl_line_id
            {where_sql}
            """
        ),
        params,
    ).scalar_one()
    return {
        "items": [dict(row) for row in rows],
        "total": int(total),
        "limit": limit,
        "offset": offset,
    }


@router.get("/review-queue/next")
def get_next_review_item(
    risk_level: str | None = None,
    category: str | None = None,
    entity: str | None = None,
    period: str | None = None,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    where_sql, params = _queue_filters(
        risk_level=risk_level,
        category=category,
        entity=entity,
        period=period,
        status="Open",
    )
    row = db.execute(
        text(
            f"""
            {QUEUE_SELECT}
            {where_sql}
            order by a.risk_score desc, a.created_at
            limit 1
            """
        ),
        params,
    ).mappings().first()
    return dict(row) if row else {"status": "empty"}


@router.get("/review-queue/{anomaly_id}")
def get_review_detail(anomaly_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    row = db.execute(
        text(
            """
            select
                a.id as anomaly_id,
                a.anomaly_category,
                a.risk_score,
                a.risk_level,
                a.reason,
                a.evidence_json,
                a.suggested_action,
                a.status,
                g.*
            from anomaly_result a
            join gl_line g on g.id = a.gl_line_id
            where a.id = :anomaly_id
            """
        ),
        {"anomaly_id": anomaly_id},
    ).mappings().first()
    return dict(row) if row else {"anomaly_id": anomaly_id, "status": "not_found"}


@router.post("/review-queue/{anomaly_id}/decision")
def save_review_decision(
    anomaly_id: str,
    decision: ReviewDecisionRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    return ReviewService().save_decision(db, anomaly_id, decision)


def _queue_filters(
    *,
    risk_level: str | None,
    category: str | None,
    entity: str | None,
    period: str | None,
    status: str | None,
) -> tuple[str, dict[str, object]]:
    clauses = []
    params: dict[str, object] = {}

    if status:
        clauses.append("a.status = :status")
        params["status"] = status
    else:
        clauses.append("a.status in ('Open', 'Pending')")

    clauses.append("g.is_active_version = true")
    clauses.append("g.present_in_latest_extract = true")

    if risk_level:
        clauses.append("a.risk_level = :risk_level")
        params["risk_level"] = risk_level
    if category:
        clauses.append("a.anomaly_category = :category")
        params["category"] = category
    if entity:
        clauses.append("g.entity_code = :entity")
        params["entity"] = entity
    if period:
        clauses.append("g.nominal_period = :period")
        params["period"] = period

    return "where " + " and ".join(clauses), params
