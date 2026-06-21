from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.export_service import ExportService
from io import BytesIO


router = APIRouter(prefix="/exports", tags=["exports"])


@router.get("/review-pack")
def export_review_pack(db: Session = Depends(get_db)) -> StreamingResponse:
    workbook = ExportService().build_review_pack(db)
    return StreamingResponse(
        BytesIO(workbook),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="GL_Anomaly_Review_Pack.xlsx"'},
    )
