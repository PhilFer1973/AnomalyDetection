from fastapi import UploadFile
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.schemas.upload import UploadValidationResponse
from app.services.gl_data_contract import read_gl_file, upload_summary
from app.services.validation_service import ValidationService
from app.utils.upload_storage import save_upload_file


class UploadService:
    async def validate(self, file: UploadFile, db: Session | None = None) -> UploadValidationResponse:
        contents = await file.read()
        file_name = file.filename or "upload"
        result = ValidationService().validate_file(file_name, contents)

        if db is None:
            return result

        file_type = file_name.lower().rsplit(".", 1)[-1] if "." in file_name else "unknown"
        try:
            upload_id = db.execute(
                text(
                    """
                    insert into upload_batch (
                        file_name,
                        file_type,
                        status,
                        row_count,
                        entity_codes,
                        period_min,
                        period_max,
                        validation_error_count
                    )
                    values (
                        :file_name,
                        :file_type,
                        :status,
                        :row_count,
                        :entity_codes,
                        :period_min,
                        :period_max,
                        :validation_error_count
                    )
                    returning id
                    """
                ),
                self._batch_parameters(file_name, file_type, contents, result),
            ).scalar_one()
        except SQLAlchemyError:
            db.rollback()
            result.message = f"{result.message} Database is not configured, so the file was not staged."
            return result

        save_upload_file(str(upload_id), file_name, contents)

        if result.errors:
            db.execute(
                text(
                    """
                    insert into upload_validation_error (
                        upload_batch_id,
                        row_number,
                        column_name,
                        error_code,
                        error_message,
                        suggested_fix
                    )
                    values (
                        :upload_batch_id,
                        :row_number,
                        :column_name,
                        :error_code,
                        :error_message,
                        :suggested_fix
                    )
                    """
                ),
                [
                    {
                        "upload_batch_id": upload_id,
                        **error.model_dump(),
                    }
                    for error in result.errors
                ],
            )

        db.commit()
        result.upload_id = str(upload_id)
        return result

    def _batch_parameters(
        self,
        file_name: str,
        file_type: str,
        contents: bytes,
        result: UploadValidationResponse,
    ) -> dict[str, object]:
        summary = {"row_count": result.row_count, "entity_codes": [], "period_min": None, "period_max": None}
        if result.status == "validated":
            frame = read_gl_file(file_name, contents)
            summary = upload_summary(frame)

        return {
            "file_name": file_name,
            "file_type": file_type,
            "status": result.status,
            "row_count": summary["row_count"],
            "entity_codes": summary["entity_codes"],
            "period_min": summary["period_min"],
            "period_max": summary["period_max"],
            "validation_error_count": result.error_count,
        }
