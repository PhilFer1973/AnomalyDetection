from __future__ import annotations

import pandas as pd

from app.schemas.upload import UploadValidationResponse, ValidationErrorRow
from app.services.gl_data_contract import REQUIRED_COLUMNS, read_gl_file
from app.utils.hashing import build_business_key
from app.utils.periods import is_valid_nominal_period


class ValidationService:
    def validate_file(self, file_name: str, contents: bytes) -> UploadValidationResponse:
        errors: list[ValidationErrorRow] = []

        try:
            frame = self._read_file(file_name, contents)
        except ValueError as exc:
            return UploadValidationResponse(
                file_name=file_name,
                row_count=0,
                error_count=1,
                status="validation_failed",
                errors=[
                    ValidationErrorRow(
                        error_code="unsupported_file",
                        error_message=str(exc),
                        suggested_fix="Upload a CSV or Excel workbook using the approved GL extract columns.",
                    )
                ],
                message="Validation failed. Correct the file and upload again.",
            )

        missing_columns = [column for column in REQUIRED_COLUMNS if column not in frame.columns]
        for column in missing_columns:
            errors.append(
                ValidationErrorRow(
                    column_name=column,
                    error_code="missing_required_column",
                    error_message=f"Required column '{column}' is missing.",
                    suggested_fix=f"Add the '{column}' column to the upload file.",
                )
            )

        if missing_columns:
            return self._response(file_name, len(frame), errors)

        if frame.empty:
            errors.append(
                ValidationErrorRow(
                    error_code="empty_file",
                    error_message="The upload contains no valid rows.",
                    suggested_fix="Upload a rolling 36-month GL extract with one row per posting line.",
                )
            )
            return self._response(file_name, 0, errors)

        business_keys: list[str] = []
        for index, row in frame.iterrows():
            row_number = int(index) + 2
            self._validate_required_text(errors, row, row_number, "entity_code", "Enter a valid entity code.")
            self._validate_required_text(errors, row, row_number, "journal_number", "Enter the journal number.")
            self._validate_required_text(errors, row, row_number, "journal_line_number", "Enter the journal line number.")
            self._validate_required_text(errors, row, row_number, "gl_account_code", "Enter the GL account code.")
            self._validate_required_text(errors, row, row_number, "gl_account_name", "Enter the GL account name.")

            period = str(row.get("nominal_period", "")).strip()
            if not is_valid_nominal_period(period):
                errors.append(
                    ValidationErrorRow(
                        row_number=row_number,
                        column_name="nominal_period",
                        error_code="invalid_period",
                        error_message="Nominal period must be in MM/YYYY format.",
                        suggested_fix="Use a valid accounting period such as 06/2026.",
                    )
                )

            for date_column in ["journal_date", "posting_datetime"]:
                if pd.isna(pd.to_datetime(row.get(date_column), errors="coerce")):
                    errors.append(
                        ValidationErrorRow(
                            row_number=row_number,
                            column_name=date_column,
                            error_code="invalid_date",
                            error_message=f"{date_column} could not be parsed as a date.",
                            suggested_fix="Use an ISO-style date such as 2026-06-28 or 2026-06-28 22:14.",
                        )
                    )

            debit = pd.to_numeric(row.get("debit_amount"), errors="coerce")
            credit = pd.to_numeric(row.get("credit_amount"), errors="coerce")
            if pd.isna(debit) or pd.isna(credit):
                errors.append(
                    ValidationErrorRow(
                        row_number=row_number,
                        column_name="debit_amount/credit_amount",
                        error_code="invalid_amount",
                        error_message="Debit or credit amount could not be parsed as numeric.",
                        suggested_fix="Use numeric values with debit as positive and credit as positive input amount.",
                    )
                )
            else:
                if debit > 0 and credit > 0:
                    errors.append(
                        ValidationErrorRow(
                            row_number=row_number,
                            column_name="debit_amount/credit_amount",
                            error_code="both_debit_and_credit_populated",
                            error_message="Both debit and credit are populated on a single line.",
                            suggested_fix="Use either debit or credit on each GL posting line, not both.",
                        )
                    )
                if debit == 0 and credit == 0:
                    errors.append(
                        ValidationErrorRow(
                            row_number=row_number,
                            column_name="debit_amount/credit_amount",
                            error_code="zero_value_line",
                            error_message="Both debit and credit are zero.",
                            suggested_fix="Remove zero-value lines or correct the posting amount.",
                        )
                    )

            business_keys.append(build_business_key(row))

        duplicates = pd.Series(business_keys).duplicated(keep=False)
        for position, is_duplicate in enumerate(duplicates):
            if is_duplicate:
                errors.append(
                    ValidationErrorRow(
                        row_number=position + 2,
                        column_name="business_key",
                        error_code="duplicate_business_key",
                        error_message="Duplicate business key found within the upload file.",
                        suggested_fix="Ensure entity, nominal period, journal number and journal line number are unique.",
                    )
                )

        return self._response(file_name, len(frame), errors)

    def _read_file(self, file_name: str, contents: bytes) -> pd.DataFrame:
        return read_gl_file(file_name, contents)

    def _validate_required_text(
        self,
        errors: list[ValidationErrorRow],
        row: pd.Series,
        row_number: int,
        column: str,
        suggested_fix: str,
    ) -> None:
        value = row.get(column)
        if pd.isna(value) or str(value).strip() == "":
            errors.append(
                ValidationErrorRow(
                    row_number=row_number,
                    column_name=column,
                    error_code="missing_required_value",
                    error_message=f"{column} is required.",
                    suggested_fix=suggested_fix,
                )
            )

    def _response(self, file_name: str, row_count: int, errors: list[ValidationErrorRow]) -> UploadValidationResponse:
        status = "validation_failed" if errors else "validated"
        message = "Validation failed. Correct the file and upload again." if errors else "Validation passed. File is ready to stage."
        return UploadValidationResponse(
            file_name=file_name,
            row_count=row_count,
            error_count=len(errors),
            status=status,
            errors=errors,
            message=message,
        )
