from sqlalchemy import text
from sqlalchemy.orm import Session


class LearningService:
    """Creates Level 2 learning signals from review decisions and manual flags."""

    OUTCOME_ADJUSTMENTS = {
        "Correct posting - no issue": -10,
        "Genuine error - correction needed": 15,
        "Unusual but acceptable": -5,
        "Policy or tax issue": 15,
        "Duplicate or reversal issue": 15,
        "Insufficient support or explanation": 10,
        "Needs further review": 0,
    }

    def score_adjustment_for_outcome(self, outcome: str) -> int:
        return self.OUTCOME_ADJUSTMENTS.get(outcome, 0)

    def create_from_review_decision(
        self,
        db: Session,
        review_decision_id: str,
        anomaly_result_id: str,
        outcome: str,
        rule_type: str,
    ) -> None:
        adjustment = self.score_adjustment_for_outcome(outcome)
        if adjustment == 0:
            return
        db.execute(
            text(
                """
                insert into learning_signal (
                    source_type,
                    source_id,
                    signal_category,
                    feature_key,
                    feature_value,
                    score_adjustment,
                    explanation
                )
                values (
                    'engine_review',
                    :source_id,
                    :signal_category,
                    'rule_type',
                    :feature_value,
                    :score_adjustment,
                    :explanation
                )
                """
            ),
            {
                "source_id": review_decision_id,
                "signal_category": outcome,
                "feature_value": rule_type,
                "score_adjustment": adjustment,
                "explanation": self._review_explanation(outcome, rule_type, adjustment, anomaly_result_id),
            },
        )

    def create_from_manual_flag(
        self,
        db: Session,
        manual_flag_id: str,
        flag_category: str,
        gl_account_code: str,
    ) -> None:
        db.execute(
            text(
                """
                insert into learning_signal (
                    source_type,
                    source_id,
                    signal_category,
                    feature_key,
                    feature_value,
                    score_adjustment,
                    explanation
                )
                values (
                    'manual_flag',
                    :source_id,
                    :signal_category,
                    'gl_account_code',
                    :feature_value,
                    10,
                    :explanation
                )
                """
            ),
            {
                "source_id": manual_flag_id,
                "signal_category": flag_category,
                "feature_value": gl_account_code,
                "explanation": "Manual flag found an item that should receive higher future review priority in this GL account context.",
            },
        )

    def _review_explanation(self, outcome: str, rule_type: str, adjustment: int, anomaly_result_id: str) -> str:
        direction = "increased" if adjustment > 0 else "reduced"
        return (
            f"Review outcome '{outcome}' {direction} future priority for rule '{rule_type}' "
            f"based on anomaly result {anomaly_result_id}."
        )
