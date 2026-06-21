from __future__ import annotations

import hashlib
from typing import Any


CONTENT_HASH_FIELDS = [
    "gl_account_code",
    "signed_amount",
    "supplier_code",
    "supplier_name",
    "customer_code",
    "customer_name",
    "invoice_number",
    "tax_code",
    "narrative",
    "posting_datetime",
    "last_amended_datetime",
    "source_system",
    "posting_type",
]


def normalise_value(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def build_business_key(row: Any) -> str:
    return "|".join(
        [
            normalise_value(row.get("entity_code")),
            normalise_value(row.get("nominal_period")),
            normalise_value(row.get("journal_number")),
            normalise_value(row.get("journal_line_number")),
        ]
    )


def build_content_hash(row: Any) -> str:
    payload = "|".join(normalise_value(row.get(field)) for field in CONTENT_HASH_FIELDS)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()
