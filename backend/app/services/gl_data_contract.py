from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from io import BytesIO
from typing import Any

import pandas as pd

from app.utils.hashing import build_business_key, build_content_hash
from app.utils.periods import period_parts, period_start_date


REQUIRED_COLUMNS = [
    "entity_code",
    "entity_name",
    "nominal_period",
    "journal_number",
    "journal_line_number",
    "journal_date",
    "posting_datetime",
    "source_system",
    "posting_type",
    "user_id",
    "gl_account_code",
    "gl_account_name",
    "account_type",
    "debit_amount",
    "credit_amount",
    "narrative",
]

OPTIONAL_COLUMNS = [
    "last_amended_datetime",
    "cost_centre",
    "project_code",
    "supplier_code",
    "supplier_name",
    "customer_code",
    "customer_name",
    "invoice_number",
    "tax_code",
    "vat_amount",
    "gross_amount",
    "attachment_indicator",
]

TEXT_COLUMNS = [
    "entity_code",
    "entity_name",
    "nominal_period",
    "journal_number",
    "journal_line_number",
    "source_system",
    "posting_type",
    "user_id",
    "gl_account_code",
    "gl_account_name",
    "account_type",
    "narrative",
    *OPTIONAL_COLUMNS[:9],
    "attachment_indicator",
]

NUMERIC_COLUMNS = ["debit_amount", "credit_amount", "vat_amount", "gross_amount"]
DATE_COLUMNS = ["journal_date"]
DATETIME_COLUMNS = ["posting_datetime", "last_amended_datetime"]


def read_gl_file(file_name: str, contents: bytes) -> pd.DataFrame:
    suffix = file_name.lower().rsplit(".", 1)[-1]
    if suffix == "csv":
        return pd.read_csv(BytesIO(contents), dtype=str)
    if suffix in {"xlsx", "xlsm"}:
        return pd.read_excel(BytesIO(contents), dtype=str)
    raise ValueError("Only CSV and Excel .xlsx/.xlsm files are supported in V1.")


def normalise_upload_frame(frame: pd.DataFrame) -> pd.DataFrame:
    normalised = frame.copy()
    for column in REQUIRED_COLUMNS + OPTIONAL_COLUMNS:
        if column not in normalised.columns:
            normalised[column] = None

    for column in TEXT_COLUMNS:
        normalised[column] = normalised[column].map(clean_text)

    for column in NUMERIC_COLUMNS:
        normalised[column] = pd.to_numeric(normalised[column], errors="coerce").fillna(0).round(2)

    normalised["journal_date"] = pd.to_datetime(normalised["journal_date"], errors="coerce").dt.date
    normalised["posting_datetime"] = pd.to_datetime(normalised["posting_datetime"], errors="coerce")
    normalised["last_amended_datetime"] = pd.to_datetime(normalised["last_amended_datetime"], errors="coerce")

    normalised["signed_amount"] = normalised["debit_amount"] - normalised["credit_amount"]
    normalised["period_month"] = normalised["nominal_period"].map(lambda value: period_parts(value)[0])
    normalised["period_year"] = normalised["nominal_period"].map(lambda value: period_parts(value)[1])
    normalised["period_start_date"] = normalised["nominal_period"].map(period_start_date)
    normalised["business_key"] = normalised.apply(build_business_key, axis=1)
    normalised["content_hash"] = normalised.apply(build_content_hash, axis=1)
    return normalised


def canonical_records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    normalised = normalise_upload_frame(frame)
    records: list[dict[str, Any]] = []

    for index, row in normalised.iterrows():
        raw_payload = {column: json_safe(row.get(column)) for column in REQUIRED_COLUMNS + OPTIONAL_COLUMNS}
        record = {
            "row_number": int(index) + 2,
            "raw_payload_json": raw_payload,
            "business_key": row["business_key"],
            "content_hash": row["content_hash"],
            "entity_code": row["entity_code"],
            "entity_name": row["entity_name"],
            "nominal_period": row["nominal_period"],
            "period_month": int(row["period_month"]),
            "period_year": int(row["period_year"]),
            "period_start_date": row["period_start_date"],
            "journal_number": row["journal_number"],
            "journal_line_number": row["journal_line_number"],
            "journal_date": row["journal_date"],
            "posting_datetime": row["posting_datetime"].to_pydatetime(),
            "last_amended_datetime": datetime_or_none(row["last_amended_datetime"]),
            "source_system": row["source_system"],
            "posting_type": row["posting_type"],
            "user_id": row["user_id"],
            "gl_account_code": row["gl_account_code"],
            "gl_account_name": row["gl_account_name"],
            "account_type": row["account_type"],
            "cost_centre": none_if_blank(row["cost_centre"]),
            "project_code": none_if_blank(row["project_code"]),
            "supplier_code": none_if_blank(row["supplier_code"]),
            "supplier_name": none_if_blank(row["supplier_name"]),
            "customer_code": none_if_blank(row["customer_code"]),
            "customer_name": none_if_blank(row["customer_name"]),
            "invoice_number": none_if_blank(row["invoice_number"]),
            "tax_code": none_if_blank(row["tax_code"]),
            "debit_amount": Decimal(str(row["debit_amount"])),
            "credit_amount": Decimal(str(row["credit_amount"])),
            "signed_amount": Decimal(str(row["signed_amount"])),
            "vat_amount": Decimal(str(row["vat_amount"])) if not pd.isna(row["vat_amount"]) else None,
            "gross_amount": Decimal(str(row["gross_amount"])) if not pd.isna(row["gross_amount"]) else None,
            "narrative": row["narrative"],
            "attachment_indicator": none_if_blank(row["attachment_indicator"]),
        }
        records.append(record)

    return records


def reconciliation_records(upload_batch_id: str, records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    frame = pd.DataFrame(records)
    if frame.empty:
        return []
    grouped = (
        frame.groupby(["entity_code", "nominal_period"], dropna=False)
        .agg(
            row_count=("business_key", "count"),
            debit_total=("debit_amount", "sum"),
            credit_total=("credit_amount", "sum"),
            signed_total=("signed_amount", "sum"),
        )
        .reset_index()
    )
    return [
        {
            "upload_batch_id": upload_batch_id,
            "entity_code": row["entity_code"],
            "nominal_period": row["nominal_period"],
            "row_count": int(row["row_count"]),
            "debit_total": Decimal(str(row["debit_total"])),
            "credit_total": Decimal(str(row["credit_total"])),
            "signed_total": Decimal(str(row["signed_total"])),
        }
        for _, row in grouped.iterrows()
    ]


def upload_summary(frame: pd.DataFrame) -> dict[str, Any]:
    if frame.empty or "nominal_period" not in frame.columns:
        return {"row_count": len(frame), "entity_codes": [], "period_min": None, "period_max": None}
    normalised = frame.copy()
    normalised["entity_code"] = normalised["entity_code"].map(clean_text)
    normalised["nominal_period"] = normalised["nominal_period"].map(clean_text)
    valid_periods = [value for value in normalised["nominal_period"].dropna().unique().tolist() if value]
    sorted_periods = sorted(valid_periods, key=lambda value: (period_parts(value)[1], period_parts(value)[0]))
    return {
        "row_count": len(frame),
        "entity_codes": sorted([value for value in normalised["entity_code"].dropna().unique().tolist() if value]),
        "period_min": sorted_periods[0] if sorted_periods else None,
        "period_max": sorted_periods[-1] if sorted_periods else None,
    }


def clean_text(value: Any) -> str:
    if value is None or pd.isna(value):
        return ""
    return str(value).strip()


def none_if_blank(value: Any) -> str | None:
    text = clean_text(value)
    return text or None


def datetime_or_none(value: Any) -> datetime | None:
    if value is None or pd.isna(value):
        return None
    if isinstance(value, datetime):
        return value
    if hasattr(value, "to_pydatetime"):
        return value.to_pydatetime()
    return pd.to_datetime(value).to_pydatetime()


def json_safe(value: Any) -> Any:
    if value is None or pd.isna(value):
        return None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    return value
