import json

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.rules import RuleUpdateRequest


router = APIRouter(prefix="/rules", tags=["rules"])


@router.get("")
def list_rules(db: Session = Depends(get_db)) -> list[dict[str, object]]:
    rows = db.execute(
        text(
            """
            select *
            from anomaly_rule
            order by rule_category, rule_name
            """
        )
    ).mappings()
    return [dict(row) for row in rows]


@router.post("/ai-review")
def ai_rule_review(db: Session = Depends(get_db)) -> dict[str, object]:
    evidence = db.execute(
        text(
            """
            select
                (select count(*) from review_decision) as review_count,
                (select count(*) from manual_review_flag) as manual_flag_count,
                (select count(*) from learning_signal where active = true) as learning_signal_count
            """
        )
    ).mappings().one()
    evidence_count = int(evidence["review_count"]) + int(evidence["manual_flag_count"])
    recommendations: list[dict[str, object]] = []

    if evidence_count < 5:
        return {
            "status": "insufficient_evidence",
            "message": "There is not enough reviewed evidence yet to recommend rule changes. Review more exceptions or create more manual flags first.",
            "evidence": dict(evidence),
            "recommendations": recommendations,
        }

    manual_rows = db.execute(
        text(
            """
            select
                gl_account_code,
                flag_category,
                count(*) as item_count
            from manual_review_flag
            group by gl_account_code, flag_category
            having count(*) >= 3
            order by item_count desc
            limit 5
            """
        )
    ).mappings()
    for row in manual_rows:
        recommendations.append(
            {
                "id": f"add-{row['gl_account_code']}-{row['flag_category']}",
                "type": "Add",
                "rule": f"Manual review pattern for GL {row['gl_account_code']}",
                "reason": f"{row['item_count']} manual flags have been raised for {row['flag_category']} in this GL account.",
                "payload": {
                    "rule_name": f"Manual review pattern - {row['gl_account_code']}",
                    "rule_category": "Manual review learning",
                    "rule_description": f"Prioritises postings in GL {row['gl_account_code']} where reviewers have manually flagged {row['flag_category']}.",
                    "rule_type": "manual_review_pattern",
                    "severity": "Medium",
                    "base_score": 60,
                    "parameters_json": {"gl_account_code": row["gl_account_code"], "flag_category": row["flag_category"]},
                },
            }
        )

    review_rows = db.execute(
        text(
            """
            select
                r.id as rule_id,
                r.rule_name,
                r.severity,
                count(*) as reviewed_count,
                count(*) filter (where d.outcome = 'Correct posting - no issue') as no_issue_count
            from review_decision d
            join anomaly_result a on a.id = d.anomaly_result_id
            join anomaly_rule r on r.id = a.rule_id
            group by r.id, r.rule_name, r.severity
            having count(*) >= 3
            order by no_issue_count desc, reviewed_count desc
            """
        )
    ).mappings()
    for row in review_rows:
        reviewed_count = int(row["reviewed_count"])
        no_issue_count = int(row["no_issue_count"])
        if reviewed_count >= 5 and no_issue_count == reviewed_count:
            recommendations.append(
                {
                    "id": f"delete-{row['rule_id']}",
                    "type": "Delete",
                    "rule_id": str(row["rule_id"]),
                    "rule": row["rule_name"],
                    "reason": "All reviewed items for this rule were judged to be correct postings. Consider disabling it until parameters are improved.",
                    "payload": {"active": False},
                }
            )
        elif reviewed_count and no_issue_count / reviewed_count >= 0.7:
            recommendations.append(
                {
                    "id": f"amend-{row['rule_id']}",
                    "type": "Amend",
                    "rule_id": str(row["rule_id"]),
                    "rule": row["rule_name"],
                    "reason": f"{no_issue_count} of {reviewed_count} reviewed items were judged to be correct postings. Consider reducing priority or tightening parameters.",
                    "payload": {"severity": "Low"},
                }
            )

    return {
        "status": "recommendations_ready" if recommendations else "no_recommendations",
        "message": "No rule changes are recommended from the current evidence." if not recommendations else "Rule recommendations generated from review evidence.",
        "evidence": dict(evidence),
        "recommendations": recommendations[:8],
    }


@router.post("/template")
def create_rule_from_template(payload: dict[str, object], db: Session = Depends(get_db)) -> dict[str, object]:
    rule_id = db.execute(
        text(
            """
            insert into anomaly_rule (
                rule_name,
                rule_category,
                rule_description,
                rule_type,
                severity,
                base_score,
                parameters_json,
                created_by
            )
            values (
                :rule_name,
                :rule_category,
                :rule_description,
                :rule_type,
                :severity,
                :base_score,
                cast(:parameters_json as jsonb),
                'local_user'
            )
            returning id
            """
        ),
        {**payload, "parameters_json": json.dumps(payload.get("parameters_json", {}))},
    ).scalar_one()
    db.commit()
    return {"status": "created", "rule_id": str(rule_id)}


@router.get("/{rule_id}")
def get_rule(rule_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    row = db.execute(text("select * from anomaly_rule where id = :rule_id"), {"rule_id": rule_id}).mappings().first()
    return dict(row) if row else {"rule_id": rule_id, "status": "not_found"}


@router.patch("/{rule_id}")
def update_rule(rule_id: str, payload: RuleUpdateRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    changes = payload.model_dump(exclude_none=True)
    if not changes:
        return {"rule_id": rule_id, "status": "no_changes"}
    assignments = []
    params: dict[str, object] = {"rule_id": rule_id}
    for key, value in changes.items():
        if key == "parameters_json":
            assignments.append("parameters_json = cast(:parameters_json as jsonb)")
            params[key] = json.dumps(value)
        else:
            assignments.append(f"{key} = :{key}")
            params[key] = value
    assignments.append("updated_at = now()")
    assignments.append("version_number = version_number + 1")
    db.execute(
        text(f"update anomaly_rule set {', '.join(assignments)} where id = :rule_id"),
        params,
    )
    db.commit()
    return {"rule_id": rule_id, "status": "updated", "changes": changes}
