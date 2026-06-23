from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.analytical_review_service import AnalyticalReviewService

router = APIRouter(tags=["analytical-review"])


@router.get("/analytical-review/summary")
def get_analytical_summary(
    entity: str,
    period: str,
    gl_account: str,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    return AnalyticalReviewService().summarize(db, entity, period, gl_account)


@router.get("/analytical-review/postings")
def get_analytical_postings(
    entity: str,
    period: str,
    gl_account: str,
    db: Session = Depends(get_db),
) -> list[dict[str, object]]:
    return AnalyticalReviewService().postings(db, entity, period, gl_account)


@router.get("/analytical-review/accounts")
def get_gl_accounts(entity: str | None = None, db: Session = Depends(get_db)) -> list[dict[str, object]]:
    return AnalyticalReviewService().accounts(db, entity)


@router.post("/manual-flags")
def create_manual_flag(payload: dict[str, object], db: Session = Depends(get_db)) -> dict[str, object]:
    return AnalyticalReviewService().create_manual_flag(db, payload)
