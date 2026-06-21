DEFAULT_RULES = [
    ("Wrong GL account", "Coding quality", "Checks narrative, supplier and account consistency.", "High", 80),
    ("VAT/client entertaining", "Tax and policy", "Flags recoverable VAT on client entertaining.", "High", 85),
    ("Unusual amount", "Value review", "Flags unusual value for supplier, account and entity.", "Medium", 65),
    ("Duplicate posting", "Duplicate or reversal", "Checks duplicate and near-duplicate invoices.", "High", 80),
    ("Vague description", "Support quality", "Flags vague narratives such as misc or adjustment.", "Medium", 55),
]


class RuleService:
    def default_rules(self) -> list[dict[str, object]]:
        return [
            {
                "rule_name": name,
                "rule_category": category,
                "rule_description": description,
                "severity": severity,
                "base_score": base_score,
                "active": True,
                "parameters_json": {},
            }
            for name, category, description, severity, base_score in DEFAULT_RULES
        ]
