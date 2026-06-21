from __future__ import annotations

import unittest
from io import BytesIO

import pandas as pd

from app.services.anomaly_engine import AnomalyEngine
from app.services.gl_data_contract import canonical_records, read_gl_file
from app.services.validation_service import ValidationService


def workbook_bytes(rows: list[dict[str, object]]) -> bytes:
    output = BytesIO()
    pd.DataFrame(rows).to_excel(output, index=False)
    return output.getvalue()


def valid_row(**overrides: object) -> dict[str, object]:
    row = {
        "entity_code": "ENT01",
        "entity_name": "Alpha Media Ltd",
        "nominal_period": "06/2026",
        "journal_number": "JNL-2026-000001",
        "journal_line_number": "1",
        "journal_date": "2026-06-28",
        "posting_datetime": "2026-06-28 22:14",
        "source_system": "AP",
        "posting_type": "Supplier Invoice",
        "user_id": "jsmith",
        "gl_account_code": "7000",
        "gl_account_name": "Travel",
        "account_type": "P&L Expense",
        "debit_amount": 1200.00,
        "credit_amount": 0.00,
        "narrative": "Train fare to client meeting",
        "last_amended_datetime": "",
        "cost_centre": "Finance",
        "project_code": "PRJ-001",
        "supplier_code": "SUP001",
        "supplier_name": "Trainline",
        "customer_code": "",
        "customer_name": "",
        "invoice_number": "INV-90881",
        "tax_code": "VAT20",
        "vat_amount": 240.00,
        "gross_amount": 1440.00,
        "attachment_indicator": "Yes",
    }
    row.update(overrides)
    return row


class OfflineServiceTests(unittest.TestCase):
    def test_valid_workbook_passes_structural_validation(self) -> None:
        result = ValidationService().validate_file("valid.xlsx", workbook_bytes([valid_row()]))

        self.assertEqual(result.status, "validated")
        self.assertEqual(result.error_count, 0)

    def test_duplicate_business_key_blocks_validation(self) -> None:
        rows = [valid_row(), valid_row()]
        result = ValidationService().validate_file("duplicate.xlsx", workbook_bytes(rows))

        self.assertEqual(result.status, "validation_failed")
        self.assertTrue(any(error.error_code == "duplicate_business_key" for error in result.errors))

    def test_canonical_records_apply_signed_amount_rule(self) -> None:
        contents = workbook_bytes([valid_row(debit_amount=0, credit_amount=250)])
        records = canonical_records(read_gl_file("credit.xlsx", contents))

        self.assertEqual(records[0]["signed_amount"], -250)
        self.assertEqual(records[0]["business_key"], "ENT01|06/2026|JNL-2026-000001|1")

    def test_anomaly_engine_explains_travel_posted_to_entertaining(self) -> None:
        row = {
            "id": "line-1",
            **valid_row(gl_account_code="7020", gl_account_name="Client Entertaining"),
            "signed_amount": 1200,
        }
        findings = AnomalyEngine().evaluate_row(row)

        self.assertTrue(any(finding.rule_type == "narrative_account_mismatch" for finding in findings))
        self.assertTrue(all(finding.reason for finding in findings))


if __name__ == "__main__":
    unittest.main()
