from typing import Any

from pydantic import BaseModel


class RuleUpdateRequest(BaseModel):
    active: bool | None = None
    severity: str | None = None
    parameters_json: dict[str, Any] | None = None
