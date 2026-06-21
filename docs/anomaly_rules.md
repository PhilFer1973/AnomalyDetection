# Anomaly Rules

V1 uses layered, explainable finance-control checks rather than a black-box model.

## Rule Families

- Wrong GL account.
- P&L category mismatch.
- VAT/client entertaining.
- Tax disallowables.
- Unusual amount.
- Duplicate posting.
- Vague description.
- Period-end manual journal.
- Dormant account.
- Capex-to-expense.
- Prepayment/accrual candidate.
- Supplier/account relationship mismatch.
- Narrative/account mismatch.

## Scoring

Scores range from 0 to 100 and support prioritisation only.

- 0 to 39: Low.
- 40 to 69: Medium.
- 70 to 100: High.

The app must not close, suppress or approve an item automatically.
