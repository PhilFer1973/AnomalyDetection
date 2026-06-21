from __future__ import annotations

import re
from datetime import date


PERIOD_PATTERN = re.compile(r"^(0[1-9]|1[0-2])/[0-9]{4}$")


def is_valid_nominal_period(value: str) -> bool:
    return bool(PERIOD_PATTERN.match(str(value).strip()))


def period_parts(value: str) -> tuple[int, int]:
    if not is_valid_nominal_period(value):
        raise ValueError("Nominal period must use MM/YYYY format.")
    month_text, year_text = value.split("/")
    return int(month_text), int(year_text)


def period_start_date(value: str) -> date:
    month, year = period_parts(value)
    return date(year, month, 1)


def add_period_months(value: str, delta: int) -> str:
    month, year = period_parts(value)
    month_index = month - 1 + delta
    new_year = year + month_index // 12
    new_month = month_index % 12 + 1
    return f"{new_month:02d}/{new_year}"
