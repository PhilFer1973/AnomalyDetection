"""Seed default anomaly rules after database connectivity is configured."""

from app.services.rule_service import RuleService


def main() -> None:
    for rule in RuleService().default_rules():
        print(rule)


if __name__ == "__main__":
    main()
