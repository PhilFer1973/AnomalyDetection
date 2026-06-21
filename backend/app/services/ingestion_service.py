from __future__ import annotations

import json

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.services.gl_data_contract import canonical_records, read_gl_file, reconciliation_records
from app.services.validation_service import ValidationService
from app.utils.upload_storage import load_upload_file


STAGING_INSERT_COLUMNS = [
    "upload_batch_id",
    "row_number",
    "raw_payload_json",
    "business_key",
    "content_hash",
    "entity_code",
    "entity_name",
    "nominal_period",
    "period_month",
    "period_year",
    "period_start_date",
    "journal_number",
    "journal_line_number",
    "journal_date",
    "posting_datetime",
    "last_amended_datetime",
    "source_system",
    "posting_type",
    "user_id",
    "gl_account_code",
    "gl_account_name",
    "account_type",
    "cost_centre",
    "project_code",
    "supplier_code",
    "supplier_name",
    "customer_code",
    "customer_name",
    "invoice_number",
    "tax_code",
    "debit_amount",
    "credit_amount",
    "signed_amount",
    "vat_amount",
    "gross_amount",
    "narrative",
    "attachment_indicator",
]


class IngestionService:
    """Controls staging and insertion of new and amended GL lines after approval."""

    def stage_upload(self, upload_id: str, db: Session) -> dict[str, int | str]:
        file_name, contents = load_upload_file(upload_id)
        validation = ValidationService().validate_file(file_name, contents)
        if validation.status != "validated":
            return {
                "upload_id": upload_id,
                "status": "validation_failed",
                "staged_rows": 0,
                "validation_error_count": validation.error_count,
            }

        frame = read_gl_file(file_name, contents)
        records = canonical_records(frame)

        db.execute(text("delete from upload_reconciliation where upload_batch_id = :upload_id"), {"upload_id": upload_id})
        db.execute(text("delete from gl_line_staging where upload_batch_id = :upload_id"), {"upload_id": upload_id})

        if records:
            staging_rows = [self._staging_parameters(upload_id, record) for record in records]
            db.execute(self._staging_insert_sql(), staging_rows)

        reconciliations = reconciliation_records(upload_id, records)
        if reconciliations:
            db.execute(
                text(
                    """
                    insert into upload_reconciliation (
                        upload_batch_id,
                        entity_code,
                        nominal_period,
                        row_count,
                        debit_total,
                        credit_total,
                        signed_total
                    )
                    values (
                        :upload_batch_id,
                        :entity_code,
                        :nominal_period,
                        :row_count,
                        :debit_total,
                        :credit_total,
                        :signed_total
                    )
                    """
                ),
                reconciliations,
            )

        db.commit()
        return {"upload_id": upload_id, "status": "staged", "staged_rows": len(records)}

    def ingest_approved_upload(self, upload_id: str, db: Session) -> dict[str, int | str]:
        db.execute(
            text(
                """
                update gl_line g
                set is_active_version = false
                from ingestion_comparison c
                where c.upload_batch_id = :upload_id
                    and c.comparison_status = 'amended'
                    and c.existing_gl_line_id = g.id
                """
            ),
            {"upload_id": upload_id},
        )

        db.execute(
            text(
                """
                update gl_line g
                set present_in_latest_extract = false
                from ingestion_comparison c
                where c.upload_batch_id = :upload_id
                    and c.comparison_status = 'missing_from_latest_extract'
                    and c.existing_gl_line_id = g.id
                """
            ),
            {"upload_id": upload_id},
        )

        db.execute(
            text(
                """
                update gl_line g
                set present_in_latest_extract = true
                from ingestion_comparison c
                where c.upload_batch_id = :upload_id
                    and c.comparison_status = 'unchanged'
                    and c.existing_gl_line_id = g.id
                """
            ),
            {"upload_id": upload_id},
        )

        result = db.execute(
            text(
                """
                insert into gl_line (
                    upload_batch_id,
                    source_staging_line_id,
                    business_key,
                    content_hash,
                    version_number,
                    is_active_version,
                    present_in_latest_extract,
                    entity_code,
                    entity_name,
                    nominal_period,
                    period_month,
                    period_year,
                    period_start_date,
                    journal_number,
                    journal_line_number,
                    journal_date,
                    posting_datetime,
                    last_amended_datetime,
                    source_system,
                    posting_type,
                    user_id,
                    gl_account_code,
                    gl_account_name,
                    account_type,
                    cost_centre,
                    project_code,
                    supplier_code,
                    supplier_name,
                    customer_code,
                    customer_name,
                    invoice_number,
                    tax_code,
                    debit_amount,
                    credit_amount,
                    signed_amount,
                    vat_amount,
                    gross_amount,
                    narrative,
                    attachment_indicator
                )
                select
                    s.upload_batch_id,
                    s.id,
                    s.business_key,
                    s.content_hash,
                    coalesce(g.version_number, 0) + 1,
                    true,
                    true,
                    s.entity_code,
                    s.entity_name,
                    s.nominal_period,
                    s.period_month,
                    s.period_year,
                    s.period_start_date,
                    s.journal_number,
                    s.journal_line_number,
                    s.journal_date,
                    s.posting_datetime,
                    s.last_amended_datetime,
                    s.source_system,
                    s.posting_type,
                    s.user_id,
                    s.gl_account_code,
                    s.gl_account_name,
                    s.account_type,
                    s.cost_centre,
                    s.project_code,
                    s.supplier_code,
                    s.supplier_name,
                    s.customer_code,
                    s.customer_name,
                    s.invoice_number,
                    s.tax_code,
                    s.debit_amount,
                    s.credit_amount,
                    s.signed_amount,
                    s.vat_amount,
                    s.gross_amount,
                    s.narrative,
                    s.attachment_indicator
                from ingestion_comparison c
                join gl_line_staging s on s.id = c.staging_line_id
                left join gl_line g on g.id = c.existing_gl_line_id
                where c.upload_batch_id = :upload_id
                    and c.comparison_status in ('new', 'amended')
                """
            ),
            {"upload_id": upload_id},
        )

        db.execute(text("update upload_batch set status = 'ingested' where id = :upload_id"), {"upload_id": upload_id})
        db.commit()
        return {"upload_id": upload_id, "inserted_lines": int(result.rowcount or 0), "status": "ingested"}

    def _staging_insert_sql(self):
        placeholders = [
            "cast(:raw_payload_json as jsonb)" if column == "raw_payload_json" else f":{column}"
            for column in STAGING_INSERT_COLUMNS
        ]
        return text(
            f"""
            insert into gl_line_staging ({", ".join(STAGING_INSERT_COLUMNS)})
            values ({", ".join(placeholders)})
            """
        )

    def _staging_parameters(self, upload_id: str, record: dict[str, object]) -> dict[str, object]:
        return {
            **{column: record.get(column) for column in STAGING_INSERT_COLUMNS if column != "upload_batch_id"},
            "upload_batch_id": upload_id,
            "raw_payload_json": json.dumps(record["raw_payload_json"], default=str),
        }
