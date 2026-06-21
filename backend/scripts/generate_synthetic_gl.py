from __future__ import annotations

import argparse
import random
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

import pandas as pd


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

ALL_COLUMNS = REQUIRED_COLUMNS + OPTIONAL_COLUMNS


@dataclass(frozen=True)
class Account:
    code: str
    name: str
    account_type: str
    normal_source: str


ENTITIES = {
    "ENT01": "Alpha Media Ltd",
    "ENT02": "Beta Communications Ltd",
}

ACCOUNTS = [
    Account("4000", "Media Revenue", "P&L Revenue", "AR"),
    Account("4100", "Consulting Revenue", "P&L Revenue", "AR"),
    Account("5000", "Cost of Sales", "P&L Expense", "AP"),
    Account("6100", "Payroll", "P&L Expense", "Payroll"),
    Account("7000", "Travel", "P&L Expense", "AP"),
    Account("7010", "Subsistence", "P&L Expense", "AP"),
    Account("7020", "Client Entertaining", "P&L Expense", "AP"),
    Account("7030", "Staff Entertaining", "P&L Expense", "AP"),
    Account("7100", "Marketing", "P&L Expense", "AP"),
    Account("7200", "Training", "P&L Expense", "AP"),
    Account("7300", "Software Subscriptions", "P&L Expense", "AP"),
    Account("7400", "IT Equipment", "Balance Sheet Asset", "Fixed Assets"),
    Account("7500", "Repairs and Maintenance", "P&L Expense", "AP"),
    Account("7600", "Professional Fees", "P&L Expense", "AP"),
    Account("7700", "Office Costs", "P&L Expense", "AP"),
    Account("8000", "Accruals", "Balance Sheet Liability", "Accruals"),
    Account("8100", "Prepayments", "Balance Sheet Asset", "Manual Journal"),
    Account("8200", "Fixed Assets", "Balance Sheet Asset", "Fixed Assets"),
    Account("9000", "VAT Control", "Balance Sheet Liability", "Manual Journal"),
    Account("9100", "Bank", "Balance Sheet Asset", "Bank"),
    Account("9200", "Trade Debtors", "Balance Sheet Asset", "AR"),
    Account("9300", "Trade Creditors", "Balance Sheet Liability", "AP"),
]

ANOMALY_CATALOGUE = [
    "Travel posted to entertaining",
    "Entertaining posted to subsistence",
    "Client entertaining with recoverable VAT",
    "Capex posted to repairs",
    "Annual software invoice requiring prepayment review",
    "Supplier normally posts to another GL account",
    "Unusual large amount",
    "Duplicate supplier invoice",
    "Near-duplicate supplier invoice",
    "Vague narrative",
    "Manual journal near period end",
    "Round-number manual journal",
    "Dormant account posting",
    "Accrual not reversed",
    "Reversal amount mismatch",
    "Revenue trend spike",
    "Cost of sales unusual reversal",
    "Missing tax code",
    "Odd tax code for account",
    "Insufficient support indicator",
]


def month_range(ending_period: str, months: int = 36) -> list[str]:
    month, year = [int(part) for part in ending_period.split("/")]
    periods: list[str] = []
    cursor = datetime(year, month, 1)
    for offset in range(months - 1, -1, -1):
        period_date = add_months(cursor, -offset)
        periods.append(period_date.strftime("%m/%Y"))
    return periods


def add_months(value: datetime, delta: int) -> datetime:
    month_index = value.month - 1 + delta
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    return datetime(year, month, 1)


def period_end(period: str) -> datetime:
    start = datetime.strptime(period, "%m/%Y")
    return add_months(start, 1) - timedelta(days=1)


def business_key(row: dict[str, Any]) -> str:
    return "|".join(
        [
            str(row["entity_code"]),
            str(row["nominal_period"]),
            str(row["journal_number"]),
            str(row["journal_line_number"]),
        ]
    )


def make_base_rows(ending_period: str, rows_per_month_entity: int, seed: int) -> list[dict[str, Any]]:
    random.seed(seed)
    suppliers = [f"SUP{i:03d}" for i in range(1, 181)]
    customers = [f"CUS{i:03d}" for i in range(1, 81)]
    users = [f"user{i:02d}" for i in range(1, 18)]
    cost_centres = ["Finance", "Operations", "Client Services", "Creative", "Commercial", "Technology"]
    periods = month_range(ending_period)
    rows: list[dict[str, Any]] = []
    journal_sequence = 1

    for period in periods:
        end_date = period_end(period)
        for entity_code, entity_name in ENTITIES.items():
            for _ in range(rows_per_month_entity):
                account = random.choice(ACCOUNTS)
                amount = round(random.lognormvariate(6.0, 0.8), 2)
                if account.account_type == "P&L Revenue":
                    debit_amount = 0.0
                    credit_amount = amount
                else:
                    debit_amount = amount
                    credit_amount = 0.0

                source_system = account.normal_source
                posting_day = random.randint(1, max(1, end_date.day))
                journal_date = end_date.replace(day=posting_day)
                supplier_code = random.choice(suppliers) if source_system in {"AP", "Fixed Assets"} else ""
                customer_code = random.choice(customers) if source_system == "AR" else ""
                invoice_number = f"INV-{random.randint(100000, 999999)}" if supplier_code else ""
                tax_code = random.choice(["VAT20", "VAT0", "EXEMPT", "OUTSIDE_SCOPE"]) if source_system in {"AP", "AR"} else ""

                rows.append(
                    {
                        "entity_code": entity_code,
                        "entity_name": entity_name,
                        "nominal_period": period,
                        "journal_number": f"JNL-{journal_date.year}-{journal_sequence:07d}",
                        "journal_line_number": "1",
                        "journal_date": journal_date.date().isoformat(),
                        "posting_datetime": (journal_date + timedelta(hours=random.randint(8, 22), minutes=random.randint(0, 59))).strftime("%Y-%m-%d %H:%M"),
                        "source_system": source_system,
                        "posting_type": posting_type_for_source(source_system),
                        "user_id": random.choice(users),
                        "gl_account_code": account.code,
                        "gl_account_name": account.name,
                        "account_type": account.account_type,
                        "debit_amount": debit_amount,
                        "credit_amount": credit_amount,
                        "narrative": normal_narrative(account),
                        "last_amended_datetime": "",
                        "cost_centre": random.choice(cost_centres),
                        "project_code": f"PRJ-{random.randint(1, 65):03d}" if random.random() < 0.45 else "",
                        "supplier_code": supplier_code,
                        "supplier_name": supplier_name(supplier_code),
                        "customer_code": customer_code,
                        "customer_name": customer_name(customer_code),
                        "invoice_number": invoice_number,
                        "tax_code": tax_code,
                        "vat_amount": round(debit_amount * 0.2, 2) if tax_code == "VAT20" else 0.0,
                        "gross_amount": round(debit_amount * 1.2, 2) if tax_code == "VAT20" else debit_amount - credit_amount,
                        "attachment_indicator": "Yes" if random.random() > 0.05 else "No",
                    }
                )
                journal_sequence += 1
    return rows


def posting_type_for_source(source_system: str) -> str:
    return {
        "AP": "Supplier Invoice",
        "AR": "Customer Invoice",
        "Manual Journal": "Manual Journal",
        "Payroll": "Payroll Journal",
        "Bank": "Bank Posting",
        "Accruals": "Accrual Journal",
        "Fixed Assets": "Asset Posting",
    }.get(source_system, "GL Posting")


def supplier_name(code: str) -> str:
    return f"Supplier {code[-3:]}" if code else ""


def customer_name(code: str) -> str:
    return f"Customer {code[-3]} Ltd" if code else ""


def normal_narrative(account: Account) -> str:
    examples = {
        "4000": "Monthly media services invoice",
        "4100": "Consulting services recharge",
        "5000": "Campaign delivery supplier cost",
        "6100": "Monthly payroll posting",
        "7000": "Train fare to client meeting",
        "7010": "Hotel and meals during client visit",
        "7020": "Client dinner after project workshop",
        "7030": "Team event refreshments",
        "7100": "Digital campaign spend",
        "7200": "Professional training course",
        "7300": "Monthly software subscription",
        "7400": "Laptop asset purchase",
        "7500": "Office repair and maintenance",
        "7600": "Legal and advisory fees",
        "7700": "Office supplies",
        "8000": "Month-end accrual",
        "8100": "Prepayment release",
        "8200": "Fixed asset addition",
        "9000": "VAT control posting",
        "9100": "Bank movement",
        "9200": "Trade debtor posting",
        "9300": "Trade creditor posting",
    }
    return examples.get(account.code, "GL posting")


def inject_anomalies(rows: list[dict[str, Any]], upload_label: str, count: int, seed: int) -> list[dict[str, str]]:
    random.seed(seed)
    labels: list[dict[str, str]] = []
    selected_indexes = random.sample(range(len(rows)), min(count, len(rows)))

    for position, row_index in enumerate(selected_indexes):
        row = rows[row_index]
        anomaly = ANOMALY_CATALOGUE[position % len(ANOMALY_CATALOGUE)]
        apply_anomaly(row, anomaly)
        labels.append(
            {
                "upload_label": upload_label,
                "gl_line_business_key": business_key(row),
                "is_injected_anomaly": "true",
                "injected_anomaly_category": anomaly,
                "expected_detection_rule": expected_rule(anomaly),
                "expected_action": expected_action(anomaly),
                "notes": f"Synthetic {upload_label} anomaly for demo review.",
            }
        )

    return labels


def apply_anomaly(row: dict[str, Any], anomaly: str) -> None:
    if anomaly == "Travel posted to entertaining":
        make_debit(row)
        row["gl_account_code"] = "7020"
        row["gl_account_name"] = "Client Entertaining"
        row["narrative"] = "Train fare to client meeting"
    elif anomaly == "Entertaining posted to subsistence":
        make_debit(row)
        row["gl_account_code"] = "7010"
        row["gl_account_name"] = "Subsistence"
        row["narrative"] = "Client dinner after workshop"
    elif anomaly == "Client entertaining with recoverable VAT":
        make_debit(row)
        row["gl_account_code"] = "7020"
        row["gl_account_name"] = "Client Entertaining"
        row["tax_code"] = "VAT20"
        row["vat_amount"] = round(float(row["debit_amount"]) * 0.2, 2)
    elif anomaly == "Capex posted to repairs":
        make_debit(row)
        row["gl_account_code"] = "7500"
        row["gl_account_name"] = "Repairs and Maintenance"
        row["narrative"] = "Laptop and monitor purchase"
    elif anomaly == "Annual software invoice requiring prepayment review":
        make_debit(row, 24000.0)
        row["gl_account_code"] = "7300"
        row["gl_account_name"] = "Software Subscriptions"
        row["narrative"] = "Annual software subscription paid upfront"
    elif anomaly == "Supplier normally posts to another GL account":
        make_debit(row)
        row["supplier_code"] = "SUP042"
        row["supplier_name"] = "Supplier 042"
        row["gl_account_code"] = "7020"
        row["gl_account_name"] = "Client Entertaining"
    elif anomaly == "Unusual large amount":
        make_debit(row, 95000.0)
    elif anomaly == "Duplicate supplier invoice":
        row["invoice_number"] = "INV-DUP-0001"
    elif anomaly == "Near-duplicate supplier invoice":
        row["invoice_number"] = "INV-DUP-000l"
    elif anomaly == "Vague narrative":
        row["narrative"] = random.choice(["misc", "journal", "adjustment"])
    elif anomaly == "Manual journal near period end":
        make_debit(row)
        row["source_system"] = "Manual Journal"
        row["posting_type"] = "Manual Journal"
        row["posting_datetime"] = period_end(row["nominal_period"]).strftime("%Y-%m-%d 22:45")
    elif anomaly == "Round-number manual journal":
        make_debit(row, 10000.0)
        row["source_system"] = "Manual Journal"
        row["posting_type"] = "Manual Journal"
    elif anomaly == "Dormant account posting":
        make_debit(row)
        row["gl_account_code"] = "7999"
        row["gl_account_name"] = "Dormant Legacy Account"
    elif anomaly == "Accrual not reversed":
        make_debit(row)
        row["gl_account_code"] = "8000"
        row["gl_account_name"] = "Accruals"
        row["narrative"] = "Accrual with no reversal identified"
    elif anomaly == "Reversal amount mismatch":
        make_debit(row, 12000.0)
        row["gl_account_code"] = "8000"
        row["gl_account_name"] = "Accruals"
        row["narrative"] = "Accrual reversal mismatch"
    elif anomaly == "Revenue trend spike":
        make_credit(row, 250000.0)
        row["gl_account_code"] = "4000"
        row["gl_account_name"] = "Media Revenue"
    elif anomaly == "Cost of sales unusual reversal":
        make_credit(row, 45000.0)
        row["gl_account_code"] = "5000"
        row["gl_account_name"] = "Cost of Sales"
    elif anomaly == "Missing tax code":
        row["tax_code"] = ""
    elif anomaly == "Odd tax code for account":
        make_debit(row)
        row["tax_code"] = "VAT20"
        row["gl_account_code"] = "6100"
        row["gl_account_name"] = "Payroll"
    elif anomaly == "Insufficient support indicator":
        row["attachment_indicator"] = "No"


def make_debit(row: dict[str, Any], amount: float | None = None) -> None:
    value = float(amount if amount is not None else row.get("debit_amount") or row.get("credit_amount") or 0)
    if value == 0:
        value = 100.0
    row["debit_amount"] = round(abs(value), 2)
    row["credit_amount"] = 0.0
    refresh_amounts(row)


def make_credit(row: dict[str, Any], amount: float | None = None) -> None:
    value = float(amount if amount is not None else row.get("credit_amount") or row.get("debit_amount") or 0)
    if value == 0:
        value = 100.0
    row["debit_amount"] = 0.0
    row["credit_amount"] = round(abs(value), 2)
    refresh_amounts(row)


def refresh_amounts(row: dict[str, Any]) -> None:
    debit = float(row.get("debit_amount") or 0)
    credit = float(row.get("credit_amount") or 0)
    if row.get("tax_code") == "VAT20" and debit > 0:
        row["vat_amount"] = round(debit * 0.2, 2)
        row["gross_amount"] = round(debit * 1.2, 2)
    else:
        row["vat_amount"] = 0.0 if row.get("tax_code") != "VAT20" else row.get("vat_amount", 0.0)
        row["gross_amount"] = round(debit - credit, 2)


def expected_rule(anomaly: str) -> str:
    mapping = {
        "Travel posted to entertaining": "Narrative/account mismatch",
        "Entertaining posted to subsistence": "P&L category mismatch",
        "Client entertaining with recoverable VAT": "VAT/client entertaining",
        "Capex posted to repairs": "Capex-to-expense",
        "Annual software invoice requiring prepayment review": "Prepayment/accrual candidate",
        "Supplier normally posts to another GL account": "Supplier/account relationship mismatch",
        "Unusual large amount": "Unusual amount",
        "Duplicate supplier invoice": "Duplicate posting",
        "Near-duplicate supplier invoice": "Duplicate posting",
        "Vague narrative": "Vague description",
        "Manual journal near period end": "Period-end manual journal",
        "Round-number manual journal": "Period-end manual journal",
        "Dormant account posting": "Dormant account",
        "Missing tax code": "Tax disallowable flags",
        "Odd tax code for account": "Tax disallowable flags",
        "Insufficient support indicator": "Vague description",
    }
    return mapping.get(anomaly, "Analytical review")


def expected_action(anomaly: str) -> str:
    if "VAT" in anomaly or "tax" in anomaly.lower():
        return "Review tax treatment"
    if "Duplicate" in anomaly or "reversal" in anomaly.lower():
        return "Check duplicate or reversal"
    if "support" in anomaly.lower() or "narrative" in anomaly.lower():
        return "Request support or explanation"
    return "Review GL coding"


def create_july_extract(june_rows: list[dict[str, Any]], rows_per_month_entity: int, seed: int) -> list[dict[str, Any]]:
    july_periods = set(month_range("07/2026"))
    july_rows = [row.copy() for row in june_rows if row["nominal_period"] in july_periods]
    july_rows.extend(make_base_rows("07/2026", rows_per_month_entity, seed)[-rows_per_month_entity * len(ENTITIES) :])

    random.seed(seed)
    amendable = random.sample(range(len(july_rows)), min(60, len(july_rows)))
    for index in amendable:
        row = july_rows[index]
        row["narrative"] = f"{row['narrative']} - amended"
        row["last_amended_datetime"] = "2026-07-15 10:30"

    return july_rows


def write_outputs(output_dir: Path, rows_per_month_entity: int, anomaly_count: int, seed: int) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)

    template = pd.DataFrame(columns=ALL_COLUMNS)
    with pd.ExcelWriter(output_dir / "Upload_Template.xlsx", engine="openpyxl") as writer:
        template.to_excel(writer, index=False, sheet_name="GL Upload")

    june_rows = make_base_rows("06/2026", rows_per_month_entity, seed)
    labels = inject_anomalies(june_rows, "GL_Extract_06_2026", anomaly_count, seed + 1)
    june_frame = pd.DataFrame(june_rows, columns=ALL_COLUMNS)
    june_frame.to_excel(output_dir / "GL_Extract_06_2026.xlsx", index=False)

    july_rows = create_july_extract(june_rows, rows_per_month_entity, seed + 2)
    labels.extend(inject_anomalies(july_rows, "GL_Extract_07_2026", anomaly_count, seed + 3))
    july_frame = pd.DataFrame(july_rows, columns=ALL_COLUMNS)
    july_frame.to_excel(output_dir / "GL_Extract_07_2026.xlsx", index=False)

    pd.DataFrame(labels).to_csv(output_dir / "Synthetic_Truth_Labels.csv", index=False)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate synthetic rolling 36-month GL extracts.")
    parser.add_argument("--output-dir", type=Path, default=Path(__file__).resolve().parents[2] / "sample_data")
    parser.add_argument("--rows-per-month-entity", type=int, default=180)
    parser.add_argument("--anomaly-count", type=int, default=300)
    parser.add_argument("--seed", type=int, default=202606)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    write_outputs(args.output_dir, args.rows_per_month_entity, args.anomaly_count, args.seed)
    print(f"Synthetic GL files written to {args.output_dir}")


if __name__ == "__main__":
    main()
