from pydantic import BaseModel, Field


OUTCOME_OPTIONS = [
    "Correct posting - no issue",
    "Genuine error - correction needed",
    "Unusual but acceptable",
    "Policy or tax issue",
    "Duplicate or reversal issue",
    "Insufficient support or explanation",
    "Needs further review",
]

ACTION_OPTIONS = [
    "No action required",
    "Correction to be made",
    "Corrected",
    "Accepted as immaterial - logged",
    "Escalated",
    "Awaiting support",
    "Rule added or amended",
]


class ReviewDecisionRequest(BaseModel):
    outcome: str
    action_taken: str
    review_reason: str = Field(min_length=1)
    additional_notes: str | None = None
    should_affect_learning: bool = True
    learning_weight: int = 1
