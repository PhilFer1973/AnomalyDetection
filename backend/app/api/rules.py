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
