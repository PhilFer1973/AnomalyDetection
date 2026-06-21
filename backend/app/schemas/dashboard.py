from pydantic import BaseModel


class DashboardMetric(BaseModel):
    label: str
    value: int | float | str
