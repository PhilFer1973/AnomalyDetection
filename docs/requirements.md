# Requirements

## V1 Scope

- Localhost FastAPI backend.
- Localhost React, TypeScript, Vite and Tailwind frontend.
- Supabase/Postgres database.
- Single-user mode, no authentication.
- Excel and CSV upload.
- Structural validation before ingestion.
- Rolling 36-month GL extract staging and comparison.
- Delta ingestion for new and amended lines only.
- One-by-one anomaly review.
- Mandatory outcome, action and reason for each review.
- Level 2 learning signals from review reasons.
- Analytical review by entity, period and GL account.
- Manual flagging from analytical review.
- Rule management-lite.
- FD/CFO dashboard summaries.
- Excel control pack export.

## V1 Exclusions

- Production deployment.
- Direct ERP extraction.
- Multi-user authentication.
- App-level period close.
- Bulk-close.
- Automatic suppression of immaterial items.
- Arbitrary code rule builder.
- Full supervised ML or reinforcement learning.
