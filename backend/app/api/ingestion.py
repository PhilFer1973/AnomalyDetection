from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.comparison_service import ComparisonService
from app.services.ingestion_service import IngestionService

router = APIRouter(prefix="/uploads", tags=["ingestion"])


@router.post("/{upload_id}/stage")
def stage_upload(upload_id: str, db: Session = Depends(get_db)) -> dict[str, int | str]:
    return IngestionService().stage_upload(upload_id, db)


@router.post("/{upload_id}/compare")
def compare_upload(upload_id: str, db: Session = Depends(get_db)) -> dict[str, int | str]:
    return ComparisonService().compare_upload(upload_id, db)


@router.get("/{upload_id}/comparison-summary")
def get_comparison_summary(upload_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    return ComparisonService().comparison_summary(upload_id, db)


@router.post("/{upload_id}/ingest")
def ingest_upload(upload_id: str, db: Session = Depends(get_db)) -> dict[str, int | str]:
    return IngestionService().ingest_approved_upload(upload_id, db)
