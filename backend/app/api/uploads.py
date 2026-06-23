from io import BytesIO

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.upload import UploadValidationResponse, ValidationErrorRow
from app.services.gl_data_contract import OPTIONAL_COLUMNS, REQUIRED_COLUMNS
from app.services.upload_service import UploadService


router = APIRouter(prefix="/uploads", tags=["uploads"])


@router.post("/validate", response_model=UploadValidationResponse)
async def validate_upload(file: UploadFile = File(...), db: Session = Depends(get_db)) -> UploadValidationResponse:
    return await UploadService().validate(file, db)


@router.get("/template")
def export_upload_template() -> StreamingResponse:
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "GL Upload Template"
    columns = REQUIRED_COLUMNS + OPTIONAL_COLUMNS
    worksheet.append(columns)
    for column_number, column_name in enumerate(columns, start=1):
        worksheet.cell(row=1, column=column_number).style = "Headline 4"
        worksheet.column_dimensions[worksheet.cell(row=1, column=column_number).column_letter].width = max(14, len(column_name) + 2)

    buffer = BytesIO()
    workbook.save(buffer)
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="Upload_Template.xlsx"'},
    )


@router.get("/{upload_id}/validation-report")
def get_validation_report(upload_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    batch = db.execute(
        text(
            """
            select id, file_name, status, row_count, entity_codes, period_min, period_max, validation_error_count
            from upload_batch
            where id = :upload_id
            """
        ),
        {"upload_id": upload_id},
    ).mappings().first()
    errors = get_validation_errors(upload_id, db)
    return {"upload": dict(batch) if batch else None, "errors": errors}


@router.get("/{upload_id}/validation-errors", response_model=list[ValidationErrorRow])
def get_validation_errors(upload_id: str, db: Session = Depends(get_db)) -> list[ValidationErrorRow]:
    rows = db.execute(
        text(
            """
            select row_number, column_name, error_code, error_message, suggested_fix
            from upload_validation_error
            where upload_batch_id = :upload_id
            order by row_number nulls first, column_name
            """
        ),
        {"upload_id": upload_id},
    ).mappings()
    return [ValidationErrorRow(**dict(row)) for row in rows]
