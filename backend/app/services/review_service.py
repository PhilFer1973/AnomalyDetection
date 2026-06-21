from app.schemas.review import ACTION_OPTIONS, OUTCOME_OPTIONS, ReviewDecisionRequest
from app.services.learning_service import LearningService
from sqlalchemy import text
from sqlalchemy.orm import Session


class ReviewService:
    def validate_decision(self, decision: ReviewDecisionRequest) -> None:
        if decision.outcome not in OUTCOME_OPTIONS:
            raise ValueError("Outcome must use an approved finance review option.")
        if decision.action_taken not in ACTION_OPTIONS:
            raise ValueError("Action must use an approved finance review option.")
        if not decision.review_reason.strip():
            raise ValueError("Reason is mandatory for every reviewed item.")

    def save_decision(self, db: Session, anomaly_id: str, decision: ReviewDecisionRequest) -> dict[str, object]:
        self.validate_decision(decision)
        anomaly = db.execute(
            text(
                """
                select a.id, a.gl_line_id, r.rule_type
                from anomaly_result a
                left join anomaly_rule r on r.id = a.rule_id
                where a.id = :anomaly_id
                """
            ),
            {"anomaly_id": anomaly_id},
        ).mappings().first()
        if anomaly is None:
            return {"anomaly_id": anomaly_id, "status": "not_found"}

        closed_status = self._status_for_action(decision.action_taken)
        review_decision_id = db.execute(
            text(
                """
                insert into review_decision (
                    anomaly_result_id,
                    gl_line_id,
                    outcome,
                    action_taken,
                    review_reason,
                    additional_notes,
                    should_affect_learning,
                    learning_weight,
                    closed_status
                )
                values (
                    :anomaly_result_id,
                    :gl_line_id,
                    :outcome,
                    :action_taken,
                    :review_reason,
                    :additional_notes,
                    :should_affect_learning,
                    :learning_weight,
                    :closed_status
                )
                returning id
                """
            ),
            {
                "anomaly_result_id": anomaly_id,
                "gl_line_id": anomaly["gl_line_id"],
                "outcome": decision.outcome,
                "action_taken": decision.action_taken,
                "review_reason": decision.review_reason,
                "additional_notes": decision.additional_notes,
                "should_affect_learning": decision.should_affect_learning,
                "learning_weight": decision.learning_weight,
                "closed_status": closed_status,
            },
        ).scalar_one()

        db.execute(
            text("update anomaly_result set status = :status where id = :anomaly_id"),
            {"status": closed_status, "anomaly_id": anomaly_id},
        )

        if decision.should_affect_learning and anomaly["rule_type"]:
            LearningService().create_from_review_decision(
                db,
                str(review_decision_id),
                anomaly_id,
                decision.outcome,
                anomaly["rule_type"],
            )

        db.commit()
        return {
            "anomaly_id": anomaly_id,
            "review_decision_id": str(review_decision_id),
            "outcome": decision.outcome,
            "action_taken": decision.action_taken,
            "status": closed_status,
        }

    def _status_for_action(self, action_taken: str) -> str:
        if action_taken in {"Awaiting support", "Escalated"}:
            return "Pending"
        return "Closed"
