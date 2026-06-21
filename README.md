# GL Anomaly Detection Review App

Localhost V1 finance-control app for reviewing general ledger anomalies.

This project follows the specification in `GL_Anomaly_Detection_Build_Spec_and_Codex_Prompt.md`.

## V1 Shape

- FastAPI backend on `http://localhost:8000`
- React, TypeScript, Vite and Tailwind frontend on `http://localhost:5173`
- Supabase/Postgres database
- Python data processing with pandas and openpyxl
- Excel and CSV upload support
- Validation before ingestion
- Rolling 36-month extract comparison
- Human review, audit trail and Level 2 learning signals

## Current Build Stage

The repository scaffold, backend skeleton, frontend skeleton, SQL migration and synthetic data generator have been created. Before implementation continues, configure the local environment and Supabase connection as described in `docs/setup.md`.

## Control Principles

- Validation protects data integrity.
- Anomaly detection reviews finance quality.
- Human review creates the audit trail.
- The system may prioritise, explain and recommend, but it must not exercise final finance judgement.
- Debit is positive and credit is negative using `signed_amount = debit_amount - credit_amount`.
- No bulk-close, no automatic suppression of immaterial items and no app-level period close in V1.
