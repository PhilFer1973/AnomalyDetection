from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.anomaly_engine import AnomalyEngine

router = APIRouter(prefix="/anomalies", tags=["anomalies"])


@router.post("/run")
def run_anomaly_engine(upload_id: str | None = None, db: Session = Depends(get_db)) -> dict[str, object]:
    findings = AnomalyEngine().run_for_upload(db, upload_id)
    return {"upload_id": upload_id, "created_anomalies": len(findings), "status": "completed"}


@router.get("")
def list_anomalies(status: str | None = None, db: Session = Depends(get_db)) -> list[dict[str, object]]:
    where_clause = "where (:status is null or a.status = :status)"
    rows = db.execute(
        text(
            f"""
            select
                a.*,
                g.entity_code,
                g.nominal_period,
                g.gl_account_code,
                g.gl_account_name,
                g.supplier_name,
                g.customer_name,
                g.signed_amount,
                g.narrative
            from anomaly_result a
            join gl_line g on g.id = a.gl_line_id
            {where_clause}
            order by a.risk_score desc, a.created_at
            """
        ),
        {"status": status},
    ).mappings()
    return [dict(row) for row in rows]


@router.get("/{anomaly_id}")
def get_anomaly_detail(anomaly_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    row = db.execute(
        text(
            """
            select
                a.*,
                g.*
            from anomaly_result a
            join gl_line g on g.id = a.gl_line_id
            where a.id = :anomaly_id
            """
        ),
        {"anomaly_id": anomaly_id},
    ).mappings().first()
    return dict(row) if row else {"anomaly_id": anomaly_id, "status": "not_found"}
