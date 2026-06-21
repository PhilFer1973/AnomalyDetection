from pydantic import BaseModel, Field


class ValidationErrorRow(BaseModel):
    row_number: int | None = None
    column_name: str | None = None
    error_code: str
    error_message: str
    suggested_fix: str


class UploadValidationResponse(BaseModel):
    upload_id: str | None = None
    file_name: str
    row_count: int = 0
    error_count: int = 0
    status: str = Field(description="validated or validation_failed")
    errors: list[ValidationErrorRow] = Field(default_factory=list)
    message: str
