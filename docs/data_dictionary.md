# Data Dictionary

## Upload Key Fields

- `entity_code`: entity code.
- `nominal_period`: accounting period in `MM/YYYY`.
- `journal_number`: business journal identifier.
- `journal_line_number`: line number within the journal.
- `business_key`: `entity_code + nominal_period + journal_number + journal_line_number`.
- `content_hash`: hash of posting fields used to detect amendments.

## Amounts

- `debit_amount`: debit value entered as a positive number.
- `credit_amount`: credit value entered as a positive number.
- `signed_amount`: canonical signed value, calculated as `debit_amount - credit_amount`.

## Core Tables

- `upload_batch`: one row per uploaded rolling extract.
- `upload_validation_error`: structural validation errors that stop ingestion.
- `gl_line_staging`: validated rows staged before comparison.
- `ingestion_comparison`: new, amended, unchanged and missing classifications.
- `gl_line`: permanent GL line versions.
- `anomaly_rule`: rule configuration.
- `anomaly_result`: engine-generated review items.
- `review_decision`: human outcome, action and reason.
- `manual_review_flag`: items flagged from analytical review.
- `learning_signal`: Level 2 feedback adjustments.
- `analytical_review_session`: saved analytical review selection and totals.
- `synthetic_truth_label`: generated demo answer key.
