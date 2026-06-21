# GL Anomaly Detection Project — Build Specification and Codex Prompt

**Project name:** GL Anomaly Detection Review App  
**Version:** V1 localhost MVP  
**Target user:** Financial Controller / Finance Director, with CFO summary view  
**Architecture:** FastAPI + React/TypeScript + Supabase/Postgres  
**Status:** Build-ready specification

---

## 0. Executive Summary

Build a professional, localhost web application for GL anomaly detection and review.

The app will allow a finance reviewer to upload a **rolling 36-month GL extract** in Excel or CSV format. The system will validate the upload before ingestion, stop invalid files, compare valid uploads to existing data, ingest only new or amended lines, run anomaly rules, present exceptions one by one in a review queue, capture outcome/action/reason for every reviewed item, learn from those review reasons, support analytical review by GL with full posting details, allow manual anomaly flagging, maintain a lightweight rules management section, and provide FD/CFO summary dashboards and Excel exports.

The project is not a generic “AI finds weird numbers” demo. It is a finance-control workflow:

> Validation protects data integrity. Anomaly detection reviews finance quality. Human review creates the audit trail. Learning improves future prioritisation without taking over accountable judgement.

---

## 1. Responsibility Assignment

### 1.1 User responsibilities

The user will:

1. Create a new local project folder.
2. Create a new GitHub repository.
3. Open the folder in Codex / coding environment.
4. Provide Supabase project details when needed:
   - Supabase project URL.
   - Supabase database connection string.
   - Supabase service role key or backend-only database credentials.
5. Run commands that Codex tells them to run:
   - Node install commands.
   - Python virtual environment setup.
   - Supabase SQL migration execution if required.
6. Test the app locally by uploading the generated sample files.
7. Review the generated anomalies and give feedback if the output needs tuning.

The user does **not** need to manually create GL test data.

### 1.2 Codex responsibilities

Codex will:

1. Create the full repository structure.
2. Build the FastAPI backend.
3. Build the React/TypeScript frontend.
4. Create the Supabase/Postgres schema SQL.
5. Create the synthetic GL data generator.
6. Generate the sample data files:
   - `Upload_Template.xlsx`
   - `GL_Extract_06_2026.xlsx`
   - `GL_Extract_07_2026.xlsx`
   - `Synthetic_Truth_Labels.csv`
7. Build upload validation.
8. Build staging/comparison/delta ingestion.
9. Build the anomaly engine.
10. Build the one-by-one review queue.
11. Build the Level 2 learning loop.
12. Build analytical review with full posting detail and manual flagging.
13. Build rule management-lite.
14. Build FD/CFO dashboard summaries.
15. Build Excel export.
16. Create local setup documentation.
17. Walk the user through any download, installation, account setup, Supabase configuration, or command-line steps when the time comes.

### 1.3 ChatGPT / planning assistant responsibilities

ChatGPT has already helped scope the project. During the build, ChatGPT can:

1. Review Codex output.
2. Help troubleshoot errors.
3. Refine anomaly rules.
4. Refine synthetic data assumptions.
5. Help create a demo script and project explanation.
6. Help prepare a professional README or portfolio write-up.

---

## 2. Locked V1 Scope

### 2.1 In scope

V1 must include:

1. Localhost FastAPI backend.
2. Localhost React/TypeScript frontend.
3. Supabase/Postgres database.
4. Single-user mode, no authentication required for V1.
5. Excel and CSV upload.
6. Upload validation before ingestion.
7. Rolling 36-month GL extract workflow.
8. Staging/comparison before permanent ingestion.
9. Delta ingestion: only new and amended lines added to permanent tables.
10. Permanent audit trail of uploads, versions, reviews, reasons, and actions.
11. Anomaly engine with rules/statistics/relationship checks.
12. Review queue with one-by-one processing.
13. Required outcome, action, and reason for every reviewed item.
14. Level 2 learning: review outcomes adjust future scoring/prioritisation.
15. Analytical review by entity, period, and GL account.
16. Analytical review must show all postings and posting details.
17. Manual anomaly flagging from analytical review.
18. Lightweight rule management.
19. FD/CFO dashboard summaries.
20. Excel export/control pack.
21. Synthetic data generator and generated test files.

### 2.2 Out of scope for V1

V1 must not include:

1. Direct ERP extraction.
2. Direct SQL Server connection to existing sample databases.
3. Streamlit.
4. Multi-user login/authentication.
5. Production deployment.
6. Vercel deployment.
7. Full rule-builder with arbitrary custom code.
8. Full supervised ML model training.
9. Full reinforcement learning implementation.
10. App-level period close control. The official close remains in the ERP.
11. Automatic suppression of immaterial items. Human judgement is required.

---

## 3. Local Architecture

```text
Browser
  ↓
React + TypeScript app on localhost
  ↓
FastAPI backend on localhost
  ↓
Python services for validation, ingestion, anomaly scoring, learning, export
  ↓
Supabase/Postgres database
```

Recommended local ports:

```text
Frontend: http://localhost:5173
Backend:  http://localhost:8000
```

The frontend must not directly write to Supabase. It should call the FastAPI backend. The backend owns validation, ingestion, scoring, review, and database writes.

---

## 4. Technology Stack

### 4.1 Backend

Use:

- Python 3.11+
- FastAPI
- Uvicorn
- SQLAlchemy
- psycopg or asyncpg
- Pydantic
- pandas
- openpyxl
- python-multipart
- xlsxwriter or openpyxl for exports
- python-dotenv

### 4.2 Frontend

Use:

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Table or AG Grid Community for tables
- Recharts for charts
- Axios or fetch client wrapper

### 4.3 Database

Use Supabase/Postgres.

For V1, provide a SQL migration file that can be run in the Supabase SQL Editor. Alembic is optional. Simplicity and clarity matter more than overengineering.

---

## 5. Repository Structure

Create this structure:

```text
gl-anomaly-detection/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── database.py
│   │   ├── api/
│   │   │   ├── uploads.py
│   │   │   ├── ingestion.py
│   │   │   ├── anomalies.py
│   │   │   ├── review.py
│   │   │   ├── analytical_review.py
│   │   │   ├── rules.py
│   │   │   ├── dashboard.py
│   │   │   └── exports.py
│   │   ├── services/
│   │   │   ├── upload_service.py
│   │   │   ├── validation_service.py
│   │   │   ├── comparison_service.py
│   │   │   ├── ingestion_service.py
│   │   │   ├── anomaly_engine.py
│   │   │   ├── review_service.py
│   │   │   ├── learning_service.py
│   │   │   ├── analytical_review_service.py
│   │   │   ├── rule_service.py
│   │   │   └── export_service.py
│   │   ├── schemas/
│   │   │   ├── upload.py
│   │   │   ├── review.py
│   │   │   ├── rules.py
│   │   │   └── dashboard.py
│   │   └── utils/
│   │       ├── hashing.py
│   │       ├── periods.py
│   │       └── files.py
│   │
│   ├── scripts/
│   │   ├── generate_synthetic_gl.py
│   │   ├── seed_rules.py
│   │   └── reset_demo_data.py
│   │
│   ├── migrations/
│   │   └── 001_init.sql
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── api/
│   │   │   └── client.ts
│   │   ├── components/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── UploadGL.tsx
│   │   │   ├── ValidationReport.tsx
│   │   │   ├── IngestionComparison.tsx
│   │   │   ├── ReviewQueue.tsx
│   │   │   ├── ReviewDetail.tsx
│   │   │   ├── AnalyticalReview.tsx
│   │   │   ├── RuleManagement.tsx
│   │   │   └── Exports.tsx
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── package.json
│   └── .env.example
│
├── docs/
│   ├── requirements.md
│   ├── data_dictionary.md
│   ├── anomaly_rules.md
│   ├── user_journey.md
│   ├── setup.md
│   └── demo_script.md
│
├── sample_data/
│   ├── Upload_Template.xlsx
│   ├── GL_Extract_06_2026.xlsx
│   ├── GL_Extract_07_2026.xlsx
│   └── Synthetic_Truth_Labels.csv
│
├── README.md
└── .gitignore
```

---

## 6. Environment Files

### 6.1 Backend `.env.example`

```env
APP_ENV=local
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:PORT/postgres
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
ALLOWED_ORIGINS=http://localhost:5173
```

### 6.2 Frontend `.env.example`

```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## 7. Upload File Format

V1 upload files contain one row per GL posting line.

### 7.1 Required columns

| Column | Required | Example | Notes |
|---|---:|---|---|
| `entity_code` | Yes | ENT01 | Entity code |
| `entity_name` | Yes | Alpha Media Ltd | Entity display name |
| `nominal_period` | Yes | 06/2026 | Must use MM/YYYY |
| `journal_number` | Yes | JNL-2026-000123 | Business journal identifier |
| `journal_line_number` | Yes | 1 | Line number within journal |
| `journal_date` | Yes | 2026-06-28 | Accounting date |
| `posting_datetime` | Yes | 2026-06-28 22:14 | Timestamp posted |
| `source_system` | Yes | AP | AP, AR, Manual, Payroll, Bank, Accruals, Fixed Assets |
| `posting_type` | Yes | Supplier Invoice | Posting type |
| `user_id` | Yes | jsmith | Poster |
| `gl_account_code` | Yes | 7400 | Nominal/GL code |
| `gl_account_name` | Yes | Travel | Account name |
| `account_type` | Yes | P&L Expense | P&L Expense, P&L Revenue, Balance Sheet Asset, etc. |
| `debit_amount` | Yes | 1200.00 | Debit is positive |
| `credit_amount` | Yes | 0.00 | Credit is negative when signed |
| `narrative` | Yes | Train fare to client meeting | Required for analysis |

### 7.2 Optional columns

| Column | Example |
|---|---|
| `last_amended_datetime` | 2026-06-29 09:45 |
| `cost_centre` | Finance |
| `project_code` | PRJ-001 |
| `supplier_code` | SUP001 |
| `supplier_name` | Trainline |
| `customer_code` | CUS001 |
| `customer_name` | Client A Ltd |
| `invoice_number` | INV-90881 |
| `tax_code` | VAT20 |
| `vat_amount` | 240.00 |
| `gross_amount` | 1440.00 |
| `attachment_indicator` | Yes |

### 7.3 Signed amount rule

The canonical signed amount must follow accounting signs:

```text
signed_amount = debit_amount - credit_amount
```

Debit is positive. Credit is negative.

---

## 8. Upload Validation Rules

Validation must happen before ingestion. If validation fails, stop. The user corrects the file and uploads a corrected version. No structurally invalid file should be ingested.

### 8.1 Structural validation errors that stop ingestion

Stop the upload if any of these occur:

1. Required column missing.
2. `entity_code` missing.
3. `nominal_period` missing or not in `MM/YYYY` format.
4. `journal_number` missing.
5. `journal_line_number` missing.
6. `journal_date` cannot be parsed.
7. `posting_datetime` cannot be parsed.
8. `gl_account_code` missing.
9. `gl_account_name` missing.
10. `debit_amount` or `credit_amount` cannot be parsed as numeric.
11. Both debit and credit are populated on a single line, unless explicitly allowed by code.
12. Both debit and credit are zero.
13. Duplicate business key within the upload file.
14. Invalid period values.
15. File contains no valid rows.

### 8.2 Reviewable finance-quality issues that should not stop ingestion

These should be ingested and flagged later as anomalies:

1. Missing or vague narrative.
2. Missing tax code.
3. Missing supplier on manual journal.
4. Date outside nominal period.
5. Missing attachment indicator.
6. Odd account/tax combination.

### 8.3 Validation report

When validation fails, show:

- File name.
- Row count.
- Error count.
- Error rows.
- Error column.
- Error message.
- Suggested fix.
- Downloadable validation error report.

---

## 9. Rolling 36-Month Ingestion Model

Each monthly upload is a full rolling 36-month extract.

The process is **not**:

```text
Initial upload 36 months, then upload only one new month.
```

It is:

```text
Each month, upload a new full rolling 36-month extract.
```

The app must stage, compare, and only ingest deltas.

### 9.1 Business key

Use this stable business key:

```text
entity_code + nominal_period + journal_number + journal_line_number
```

### 9.2 Content hash

Create a content hash using fields such as:

```text
gl_account_code
signed_amount
supplier_code
supplier_name
customer_code
customer_name
invoice_number
tax_code
narrative
posting_datetime
last_amended_datetime
source_system
posting_type
```

### 9.3 Comparison classifications

Classify staged rows as:

| Classification | Meaning | Treatment |
|---|---|---|
| `new` | Business key not previously seen | Insert into permanent GL |
| `unchanged` | Business key and content hash already exist | Do not duplicate |
| `amended` | Same business key, different content hash | Insert new version; mark previous inactive |
| `missing_from_latest_extract` | Previously present but absent from latest rolling extract | Mark as not present in latest extract; do not delete |
| `duplicate_in_upload` | Same business key appears more than once in file | Validation error / stop upload |

### 9.4 User approval

After comparison, show a summary:

| Category | Count |
|---|---:|
| New lines | x |
| Amended lines | x |
| Unchanged lines | x |
| Missing from latest extract | x |

Only ingest after the user approves.

---

## 10. Database Schema

Create `backend/migrations/001_init.sql` with the tables below.

Use UUID primary keys where practical. Use `created_at` timestamps. Add indexes for common filters.

### 10.1 `upload_batch`

Purpose: One record per uploaded 36-month extract.

Fields:

- `id uuid primary key`
- `file_name text not null`
- `file_type text not null`
- `uploaded_at timestamptz not null default now()`
- `uploaded_by text default 'local_user'`
- `status text not null` values: `uploaded`, `validation_failed`, `validated`, `compared`, `ingested`, `failed`
- `row_count integer`
- `entity_codes text[]`
- `period_min text`
- `period_max text`
- `validation_error_count integer default 0`
- `notes text`

### 10.2 `upload_validation_error`

Purpose: Validation errors for failed uploads.

Fields:

- `id uuid primary key`
- `upload_batch_id uuid references upload_batch(id)`
- `row_number integer`
- `column_name text`
- `error_code text`
- `error_message text`
- `suggested_fix text`
- `created_at timestamptz default now()`

### 10.3 `gl_line_staging`

Purpose: Validated rows staged before comparison/ingestion.

Fields:

- `id uuid primary key`
- `upload_batch_id uuid references upload_batch(id)`
- `row_number integer not null`
- `raw_payload_json jsonb not null`
- `business_key text not null`
- `content_hash text not null`
- canonical columns matching `gl_line`
- `created_at timestamptz default now()`

### 10.4 `upload_reconciliation`

Purpose: Row counts and totals by upload/entity/period.

Fields:

- `id uuid primary key`
- `upload_batch_id uuid references upload_batch(id)`
- `entity_code text`
- `nominal_period text`
- `row_count integer`
- `debit_total numeric(18,2)`
- `credit_total numeric(18,2)`
- `signed_total numeric(18,2)`
- `created_at timestamptz default now()`

### 10.5 `ingestion_comparison`

Purpose: Comparison result for each staged row.

Fields:

- `id uuid primary key`
- `upload_batch_id uuid references upload_batch(id)`
- `staging_line_id uuid references gl_line_staging(id)`
- `business_key text not null`
- `comparison_status text not null` values: `new`, `unchanged`, `amended`, `missing_from_latest_extract`
- `existing_gl_line_id uuid null`
- `existing_content_hash text null`
- `new_content_hash text null`
- `created_at timestamptz default now()`

### 10.6 `gl_line`

Purpose: Permanent canonical GL line table.

Fields:

- `id uuid primary key`
- `upload_batch_id uuid references upload_batch(id)`
- `source_staging_line_id uuid references gl_line_staging(id)`
- `business_key text not null`
- `content_hash text not null`
- `version_number integer not null default 1`
- `is_active_version boolean not null default true`
- `present_in_latest_extract boolean not null default true`
- `entity_code text not null`
- `entity_name text not null`
- `nominal_period text not null`
- `period_month integer not null`
- `period_year integer not null`
- `period_start_date date not null`
- `journal_number text not null`
- `journal_line_number text not null`
- `journal_date date not null`
- `posting_datetime timestamptz not null`
- `last_amended_datetime timestamptz null`
- `source_system text not null`
- `posting_type text not null`
- `user_id text not null`
- `gl_account_code text not null`
- `gl_account_name text not null`
- `account_type text not null`
- `cost_centre text null`
- `project_code text null`
- `supplier_code text null`
- `supplier_name text null`
- `customer_code text null`
- `customer_name text null`
- `invoice_number text null`
- `tax_code text null`
- `debit_amount numeric(18,2) not null`
- `credit_amount numeric(18,2) not null`
- `signed_amount numeric(18,2) not null`
- `vat_amount numeric(18,2) null`
- `gross_amount numeric(18,2) null`
- `narrative text not null`
- `attachment_indicator text null`
- `created_at timestamptz default now()`

Indexes:

- `business_key`
- `content_hash`
- `entity_code, nominal_period`
- `entity_code, gl_account_code, nominal_period`
- `supplier_code`
- `invoice_number`

### 10.7 `anomaly_rule`

Purpose: Configurable anomaly rules.

Fields:

- `id uuid primary key`
- `rule_name text not null`
- `rule_category text not null`
- `rule_description text not null`
- `rule_type text not null`
- `severity text not null` values: `Low`, `Medium`, `High`
- `base_score integer not null`
- `active boolean not null default true`
- `parameters_json jsonb not null default '{}'::jsonb`
- `created_by text default 'system'`
- `created_at timestamptz default now()`
- `updated_at timestamptz default now()`
- `version_number integer not null default 1`

### 10.8 `anomaly_result`

Purpose: Engine-generated anomaly results.

Fields:

- `id uuid primary key`
- `gl_line_id uuid references gl_line(id)`
- `upload_batch_id uuid references upload_batch(id)`
- `rule_id uuid references anomaly_rule(id)`
- `anomaly_category text not null`
- `risk_score integer not null`
- `risk_level text not null` values: `Low`, `Medium`, `High`
- `reason text not null`
- `evidence_json jsonb not null default '{}'::jsonb`
- `suggested_action text null`
- `status text not null default 'Open'` values: `Open`, `Reviewed`, `Pending`, `Closed`
- `created_at timestamptz default now()`

### 10.9 `review_decision`

Purpose: Human review outcome, action, reason.

Fields:

- `id uuid primary key`
- `anomaly_result_id uuid references anomaly_result(id)`
- `gl_line_id uuid references gl_line(id)`
- `reviewed_at timestamptz default now()`
- `reviewed_by text default 'local_user'`
- `outcome text not null`
- `action_taken text not null`
- `review_reason text not null`
- `additional_notes text null`
- `should_affect_learning boolean not null default true`
- `learning_weight integer default 1`
- `closed_status text not null default 'Closed'`

### 10.10 `manual_review_flag`

Purpose: Issues manually flagged from analytical review.

Fields:

- `id uuid primary key`
- `gl_line_id uuid references gl_line(id)`
- `entity_code text not null`
- `nominal_period text not null`
- `gl_account_code text not null`
- `flag_category text not null`
- `flag_reason text not null`
- `action_taken text not null`
- `created_by text default 'local_user'`
- `created_at timestamptz default now()`

### 10.11 `learning_signal`

Purpose: Level 2 learning adjustments from review outcomes.

Fields:

- `id uuid primary key`
- `source_type text not null` values: `engine_review`, `manual_flag`
- `source_id uuid not null`
- `signal_category text not null`
- `feature_key text not null`
- `feature_value text not null`
- `score_adjustment integer not null`
- `explanation text not null`
- `effective_from timestamptz default now()`
- `active boolean not null default true`
- `created_at timestamptz default now()`

### 10.12 `analytical_review_session`

Purpose: GL analytical review sessions.

Fields:

- `id uuid primary key`
- `entity_code text not null`
- `nominal_period text not null`
- `gl_account_code text not null`
- `prior_period text not null`
- `same_period_last_year text not null`
- `current_period_total numeric(18,2)`
- `prior_period_total numeric(18,2)`
- `same_period_last_year_total numeric(18,2)`
- `movement_vs_prior numeric(18,2)`
- `movement_vs_prior_pct numeric(18,4)`
- `movement_vs_last_year numeric(18,2)`
- `movement_vs_last_year_pct numeric(18,4)`
- `review_status text default 'Not started'`
- `review_notes text null`
- `created_at timestamptz default now()`

### 10.13 `synthetic_truth_label`

Purpose: Hidden answer key for demo/testing only.

Fields:

- `id uuid primary key`
- `gl_line_business_key text not null`
- `is_injected_anomaly boolean not null`
- `injected_anomaly_category text null`
- `expected_detection_rule text null`
- `expected_action text null`
- `notes text null`
- `created_at timestamptz default now()`

---

## 11. API Contracts

Implement these endpoints.

### 11.1 Upload and validation

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/uploads/validate` | Upload Excel/CSV, create upload batch, validate structure |
| GET | `/uploads/{upload_id}/validation-report` | Fetch validation report |
| GET | `/uploads/{upload_id}/validation-errors` | Fetch detailed errors |

If validation fails, do not stage for ingestion.

### 11.2 Staging/comparison/ingestion

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/uploads/{upload_id}/stage` | Stage validated rows |
| POST | `/uploads/{upload_id}/compare` | Compare staged upload to permanent GL |
| GET | `/uploads/{upload_id}/comparison-summary` | Get comparison summary |
| POST | `/uploads/{upload_id}/ingest` | Ingest new/amended rows after user approval |

### 11.3 Anomalies

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/anomalies/run` | Run anomaly engine for latest upload or selected scope |
| GET | `/anomalies` | List anomalies with filters |
| GET | `/anomalies/{id}` | Get anomaly detail |

### 11.4 Review queue

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/review-queue` | Fetch open review items |
| GET | `/review-queue/{id}` | Fetch review detail |
| POST | `/review-queue/{id}/decision` | Save outcome/action/reason and create learning signal |

### 11.5 Analytical review

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/analytical-review/summary` | Get current/prior/prior-year GL comparison |
| GET | `/analytical-review/postings` | Get all postings for selected entity/period/GL |
| POST | `/manual-flags` | Manually flag a posting from analytical review |

### 11.6 Rules

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/rules` | List anomaly rules |
| GET | `/rules/{id}` | Get rule detail |
| PATCH | `/rules/{id}` | Update active/severity/parameters |
| POST | `/rules/template` | Optional stretch: create rule from template |

### 11.7 Dashboard and exports

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | CFO/FD summary metrics |
| GET | `/dashboard/trends` | Monthly trends |
| GET | `/exports/review-pack` | Download Excel control pack |

---

## 12. Frontend Pages

### 12.1 Dashboard

Show:

- Open exceptions by month.
- Confirmed issues by category.
- Exception value by month.
- Issues by entity.
- Repeat issue categories.
- Items accepted as immaterial — logged.
- Items found manually.
- Detection quality trend.

### 12.2 Upload GL

Features:

- File upload control for Excel/CSV.
- Upload instructions.
- Required column list.
- Validation status.
- Link to validation report.

### 12.3 Validation Report

Show:

- File summary.
- Row count.
- Period range.
- Entities found.
- Validation status.
- Error table if failed.
- Download validation error report.
- Clear instruction: “Correct the file and upload again.”

### 12.4 Ingestion Comparison

Show:

- New lines count.
- Amended lines count.
- Unchanged lines count.
- Missing from latest extract count.
- Debit/credit/signed total summary.
- Button: “Approve ingestion”.

### 12.5 Review Queue

Show one-by-one review workflow.

Fields:

- Risk level.
- Category.
- Entity.
- Period.
- GL account.
- Amount.
- Supplier/customer.
- Narrative.
- Why flagged.
- Suggested review.
- Status.

No bulk-close in V1.

### 12.6 Review Detail

Show full posting detail and require:

- Outcome.
- Action.
- Reason.

Outcome options:

1. Correct posting — no issue.
2. Genuine error — correction needed.
3. Unusual but acceptable.
4. Policy or tax issue.
5. Duplicate or reversal issue.
6. Insufficient support or explanation.
7. Needs further review.

Action options:

1. No action required.
2. Correction to be made.
3. Corrected.
4. Accepted as immaterial — logged.
5. Escalated.
6. Awaiting support.
7. Rule added or amended.

Reason is mandatory.

### 12.7 Analytical Review

Filters:

- Entity.
- Nominal period.
- GL account.

Summary:

- Current period total.
- Prior period total.
- Same period last year total.
- Movement vs prior.
- Movement vs prior percentage.
- Movement vs same period last year.
- Movement vs same period last year percentage.

Posting detail table must show all postings and fields including:

- Journal number.
- Journal date.
- Source system.
- User.
- Supplier/customer.
- Project.
- Cost centre.
- Tax code.
- Invoice number.
- Debit.
- Credit.
- Signed amount.
- Narrative.
- Existing engine flag indicator.
- Manual flag button.

### 12.8 Rule Management

Show:

- Rule name.
- Category.
- Description.
- Severity.
- Active status.
- Parameters JSON or simple parameter editor.

Allow:

- Turn on/off.
- Change severity.
- Edit simple parameters such as keyword lists, account lists, tax code lists.

### 12.9 Exports

Allow download of Excel control pack including:

- Open anomalies.
- Reviewed anomalies.
- Review decisions.
- Manual flags.
- Dashboard summary.
- Rule list.
- Ingestion comparison summary.

---

## 13. Synthetic Data Generator

Codex must create `backend/scripts/generate_synthetic_gl.py`.

### 13.1 Business context

Create a professional services / media-style group.

Entities:

1. `ENT01` — Alpha Media Ltd.
2. `ENT02` — Beta Communications Ltd.

Period format:

```text
MM/YYYY
```

Generate 36 months for the first upload ending `06/2026`.

Generate a second rolling 36-month extract ending `07/2026`.

### 13.2 Files to generate

Codex must generate:

1. `sample_data/Upload_Template.xlsx`
2. `sample_data/GL_Extract_06_2026.xlsx`
3. `sample_data/GL_Extract_07_2026.xlsx`
4. `sample_data/Synthetic_Truth_Labels.csv`

### 13.3 Data volume

Suggested target:

- 2 entities.
- 36 months.
- 60–100 GL accounts.
- 150–250 suppliers.
- 50–100 customers.
- 10–20 users.
- 50,000–100,000 GL lines across the extract.
- 500–1,500 injected anomaly labels.

For performance, Codex can start smaller, e.g. 15,000–30,000 lines, but structure the generator so volume can be increased.

### 13.4 Source systems

Include:

- AP.
- AR.
- Manual Journal.
- Payroll.
- Bank.
- Accruals.
- Fixed Assets.

### 13.5 Important GL categories

Include accounts for:

- Revenue.
- Cost of sales.
- Travel.
- Subsistence.
- Client entertaining.
- Staff entertaining.
- Marketing.
- Training.
- Software subscriptions.
- IT equipment.
- Repairs and maintenance.
- Professional fees.
- Office costs.
- Payroll.
- Accruals.
- Prepayments.
- Fixed assets.
- VAT control.
- Bank.
- Trade debtors.
- Trade creditors.

### 13.6 Injected anomaly catalogue

Inject known anomalies including:

1. Travel posted to entertaining.
2. Entertaining posted to subsistence.
3. Client entertaining with recoverable VAT.
4. Laptop/server/furniture posted to repairs instead of fixed assets.
5. Annual software invoice fully expensed, possible prepayment.
6. Supplier normally posted to one GL account but appears elsewhere.
7. Unusual large amount for supplier/account/entity.
8. Duplicate supplier invoice.
9. Near-duplicate supplier invoice.
10. Vague narrative such as “misc”, “journal”, “adjustment”.
11. Manual journal near period end.
12. Round-number manual journal.
13. Dormant account posting.
14. Accrual not reversed.
15. Reversal amount mismatch.
16. Revenue trend spike.
17. Cost of sales unusual reversal.
18. Missing tax code.
19. Odd tax code for account.
20. Insufficient support indicator.

Every injected anomaly must have a truth-label row.

### 13.7 July rolling extract requirements

The `GL_Extract_07_2026.xlsx` file must include:

- Full rolling 36 months ending 07/2026.
- Prior 35 months mostly unchanged.
- New July 2026 postings.
- Some amended historical lines.
- Some corrected prior-period lines.
- Oldest month from the June extract dropping out.
- New anomalies for July.
- Some prior anomalies corrected or amended.

This is essential to test the rolling extract delta-ingestion process.

---

## 14. Anomaly Engine

Create a layered, explainable finance-control engine.

The engine must not be a black-box ML model.

### 14.1 Rule families

Implement these V1 rule families:

1. Wrong GL account.
2. P&L category mismatch.
3. VAT/client entertaining.
4. Tax disallowables.
5. Unusual amount.
6. Duplicate posting.
7. Vague description.
8. Period-end manual journal.
9. Dormant account.
10. Capex-to-expense.
11. Prepayment/accrual candidate.
12. Supplier/account relationship mismatch.
13. Narrative/account mismatch.

### 14.2 Scoring

Use score range 0–100.

| Score | Risk level |
|---:|---|
| 0–39 | Low |
| 40–69 | Medium |
| 70–100 | High |

The score is for prioritisation only. It must not close or suppress items automatically.

### 14.3 Plain-English reasons

Every anomaly result must include a clear explanation.

Example:

> Supplier normally posts to Travel, but this line was posted to Client Entertaining. The narrative contains “train fare”, which is more consistent with Travel. Review the GL coding and VAT treatment.

### 14.4 Learning adjustment

Learning signals can increase or decrease future scores.

Examples:

- If reviewer confirms genuine error, increase future score for similar pattern.
- If reviewer confirms correct posting, reduce future priority for similar pattern.
- If accepted as immaterial, continue to raise but indicate previous immaterial acceptance.
- If manual flag found item missed by engine, create a learning signal to increase future detection for similar pattern.

---

## 15. Level 2 Learning Loop

The learning loop is not full reinforcement learning in V1. It is a controlled feedback-adjustment layer.

### 15.1 User-facing principle

The tool learns from reviewer reasons and improves future prioritisation.

### 15.2 Control principle

The tool must not take over final finance judgement.

### 15.3 Review outcomes and learning effects

| Outcome | Learning effect |
|---|---|
| Correct posting — no issue | Reduce similar alert priority |
| Genuine error — correction needed | Increase similar alert priority |
| Unusual but acceptable | Keep flag but reduce urgency in same context |
| Policy or tax issue | Increase confidence for related rule |
| Duplicate or reversal issue | Strengthen duplicate/reversal rules |
| Insufficient support or explanation | Keep/increase support-related priority |
| Needs further review | No learning effect until resolved |

### 15.4 Actions

| Action | Treatment |
|---|---|
| No action required | Close item |
| Correction to be made | Keep as confirmed issue |
| Corrected | Record correction completed |
| Accepted as immaterial — logged | Keep audit trail; do not suppress automatically |
| Escalated | Keep visible in dashboard |
| Awaiting support | Keep pending |
| Rule added or amended | Trigger relevant future rule behaviour |

---

## 16. Rule Management-Lite

V1 must include a rule management page.

### 16.1 V1 capabilities

Allow the user to:

- View rules.
- Activate/deactivate rules.
- Change severity.
- Edit simple parameters.

Simple parameters include:

- Keywords.
- GL account lists.
- Tax code lists.
- Supplier lists.
- Threshold values.

### 16.2 V1 stretch capability

If practical, add “create from template”.

Example templates:

1. Narrative keyword against GL.
2. Tax code against GL.
3. Supplier usually posts elsewhere.
4. Vague description.
5. Large amount by supplier/account.

Do not implement arbitrary free-form code rules in V1.

---

## 17. Dashboard Metrics

Build FD/CFO summary view.

Show:

1. Open exceptions by month.
2. Confirmed issues by month.
3. Confirmed issues by category.
4. Exception value by category.
5. Issues by entity.
6. Items accepted as immaterial — logged.
7. Items found manually.
8. Repeat issue categories.
9. Rule firing trend.
10. Review status summary.
11. Detection quality trend.

Use finance-friendly labels. Avoid technical labels such as false positive and recall in the UI.

---

## 18. Plain-Language UI Labels

Do not expose technical ML terms to the user.

| Technical term | UI wording |
|---|---|
| False positive | Correct posting — no issue |
| True positive | Confirmed issue |
| Corrected error | Genuine error — correction needed |
| False negative | Issue found manually |
| Precision | Quality of system flags |
| Recall | Coverage of issues found |
| Model performance | Detection quality trend |

---

## 19. Acceptance Tests

The project is successful when the user can:

1. Start FastAPI locally.
2. Start React locally.
3. Generate sample data using the Python script.
4. Upload `GL_Extract_06_2026.xlsx`.
5. See validation fail if the file is deliberately broken.
6. Download the validation error report.
7. Correct/reupload a valid file.
8. Stage and compare the valid file.
9. Approve ingestion.
10. Confirm only new/amended rows are written permanently.
11. Run anomaly engine.
12. Review anomalies one by one.
13. Save outcome, action, and reason for each item.
14. See learning signals created.
15. Open analytical review for a GL account.
16. See current period, prior period, same period last year.
17. See all posting details.
18. Manually flag a missed anomaly.
19. See manual flag enter the review/learning workflow.
20. View dashboard trends.
21. Export an Excel review pack.
22. Upload `GL_Extract_07_2026.xlsx`.
23. Confirm the app handles the rolling 36-month extract correctly.
24. Confirm old review history remains intact.
25. Confirm no app-level close period workflow exists.

---

## 20. Build Order

Codex must build in this order:

1. Create repo structure.
2. Create backend FastAPI skeleton.
3. Create frontend React/Vite/TypeScript skeleton.
4. Create Supabase schema SQL migration.
5. Create synthetic GL generator.
6. Generate sample files.
7. Build upload validation.
8. Build staging and comparison.
9. Build controlled ingestion.
10. Build initial anomaly rules and scoring.
11. Build review queue and review detail.
12. Build required outcome/action/reason save flow.
13. Build learning signal adjustments.
14. Build analytical review with full postings.
15. Build manual flagging from analytical review.
16. Build rule management-lite.
17. Build dashboard.
18. Build Excel export.
19. Add setup documentation.
20. Add demo script.
21. Polish UI.
22. Run tests.

---

## 21. Instructions for Codex

Paste the following prompt into Codex.

---

# Codex Build Prompt

You are building a professional CFO/FD-grade GL anomaly detection and review web app.

Create a complete local development project using:

- FastAPI backend.
- React + TypeScript + Vite frontend.
- Tailwind CSS.
- Supabase/Postgres database.
- Python data processing with pandas/openpyxl.
- Excel/CSV upload support.

The app will run locally first. Do not deploy to Vercel, Render, Azure, or any other hosting in V1.

## Product goal

Build a finance-control workflow that uploads a rolling 36-month GL extract, validates it before ingestion, compares it to existing GL history, ingests only new/amended rows, runs anomaly detection, presents anomalies one by one for human review, captures outcome/action/reason, learns from those review reasons, supports analytical review by GL with full posting detail and manual flagging, manages anomaly rules lightly, and shows FD/CFO trend summaries with Excel export.

This is not a generic outlier detector. It is a finance-led control process.

## Critical control principles

1. Validation happens before ingestion.
2. If structural validation fails, stop and show an error report. Do not ingest.
3. The user corrects the file and uploads a corrected version.
4. Each upload is a full rolling 36-month extract.
5. Do not duplicate unchanged historical lines.
6. Only new and amended lines are ingested into the permanent GL table.
7. Never delete historical GL or review records.
8. Debit is positive and credit is negative using `signed_amount = debit_amount - credit_amount`.
9. Review items must be processed one by one in V1.
10. No bulk-close in V1.
11. Every reviewed item requires outcome, action, and reason.
12. The tool may prioritise, explain, and recommend, but it must not exercise final finance judgement.
13. Do not automatically suppress immaterial items. Human reviewers decide and the decision is logged.
14. Use finance-friendly wording, not technical ML wording.
15. No app-level period close. Close remains in the ERP.

## Responsibilities

You, Codex, are responsible for creating:

1. The full repo structure.
2. Backend and frontend apps.
3. Database schema SQL.
4. Synthetic data generator.
5. Generated test data files:
   - `Upload_Template.xlsx`
   - `GL_Extract_06_2026.xlsx`
   - `GL_Extract_07_2026.xlsx`
   - `Synthetic_Truth_Labels.csv`
6. Upload validation.
7. Staging/comparison/delta ingestion.
8. Anomaly engine.
9. Review queue.
10. Learning loop.
11. Analytical review.
12. Rule management-lite.
13. Dashboard.
14. Excel export.
15. Setup documentation.
16. Demo script.

The user should only need to create a local folder, create a GitHub repo, provide Supabase details, and run commands you explain clearly.

When a setup step requires the user to download, install, create, or configure something, stop and explain exactly what they need to do before continuing.

## Required repository structure

Use the structure from this specification.

## Database

Create `backend/migrations/001_init.sql` for Supabase/Postgres with these core tables:

- `upload_batch`
- `upload_validation_error`
- `gl_line_staging`
- `upload_reconciliation`
- `ingestion_comparison`
- `gl_line`
- `anomaly_rule`
- `anomaly_result`
- `review_decision`
- `manual_review_flag`
- `learning_signal`
- `analytical_review_session`
- `synthetic_truth_label`

Use UUID primary keys, timestamps, and useful indexes.

## Synthetic data generator

Create `backend/scripts/generate_synthetic_gl.py`.

It must create a professional services/media-style group with 2 entities:

- `ENT01` — Alpha Media Ltd.
- `ENT02` — Beta Communications Ltd.

Generate:

- `sample_data/Upload_Template.xlsx`
- `sample_data/GL_Extract_06_2026.xlsx`
- `sample_data/GL_Extract_07_2026.xlsx`
- `sample_data/Synthetic_Truth_Labels.csv`

The June file is the initial rolling 36-month extract ending 06/2026.

The July file is the next rolling 36-month extract ending 07/2026 and must include:

- mostly unchanged prior rows;
- new July rows;
- amended historical rows;
- missing oldest-period rows due to rolling window;
- corrected prior-period rows;
- new anomalies;
- truth labels.

Inject realistic anomalies including:

- travel posted to entertaining;
- entertaining posted to subsistence;
- client entertaining with recoverable VAT;
- capex posted to repairs;
- annual software invoice requiring prepayment review;
- duplicate invoice;
- near-duplicate invoice;
- unusual amount;
- supplier/account mismatch;
- vague narrative;
- period-end manual journal;
- round-number manual journal;
- dormant account posting;
- accrual/reversal issue;
- missing tax code;
- odd tax code;
- insufficient support indicator.

## Upload validation

Implement validation so invalid uploads stop and are not ingested.

Stop upload for:

- missing required columns;
- invalid nominal period;
- missing entity;
- missing journal number;
- missing journal line number;
- invalid dates;
- invalid numeric amounts;
- duplicate business key in the file;
- both debit and credit zero;
- no valid rows.

Reviewable finance-quality issues should be ingested and later flagged, not stop upload.

## Ingestion comparison

Use business key:

`entity_code + nominal_period + journal_number + journal_line_number`

Use content hash to detect changes.

Classify rows:

- new;
- unchanged;
- amended;
- missing from latest extract.

Only new/amended rows are inserted into permanent `gl_line`.

## Anomaly engine

Implement layered, explainable rules:

- wrong GL account;
- P&L category mismatch;
- VAT/client entertaining;
- tax disallowable flags;
- unusual amount;
- duplicate posting;
- vague description;
- period-end manual journal;
- dormant account;
- capex-to-expense;
- prepayment/accrual candidate;
- supplier/account relationship mismatch;
- narrative/account mismatch.

Every anomaly must have:

- category;
- score 0–100;
- risk level Low/Medium/High;
- plain-English reason;
- evidence JSON;
- suggested action.

## Review workflow

Review is one by one.

Outcome options:

1. Correct posting — no issue.
2. Genuine error — correction needed.
3. Unusual but acceptable.
4. Policy or tax issue.
5. Duplicate or reversal issue.
6. Insufficient support or explanation.
7. Needs further review.

Action options:

1. No action required.
2. Correction to be made.
3. Corrected.
4. Accepted as immaterial — logged.
5. Escalated.
6. Awaiting support.
7. Rule added or amended.

Outcome, action, and reason are mandatory.

## Learning loop

Implement Level 2 learning.

Review decisions create `learning_signal` rows.

Learning signals adjust future/open item scoring and prioritisation.

Do not train a full ML model in V1.

Do not overwrite closed review decisions.

## Analytical review

Create a page where the user selects:

- entity;
- nominal period;
- GL account.

Show:

- current period total;
- prior period total;
- same period last year total;
- movements and percentages;
- all posting details for the selected current period and GL.

The posting detail table must include a manual flag button.

Manual flags must enter the same learning/review ecosystem.

## Rule management-lite

Create a page that lets the user:

- view rules;
- activate/deactivate rules;
- change severity;
- edit simple parameters such as keywords, GL lists, tax codes, thresholds.

Do not implement arbitrary code rule creation in V1.

## Dashboard

Create FD/CFO dashboard showing:

- open exceptions by month;
- confirmed issues by month;
- confirmed issues by category;
- exception value by category;
- issues by entity;
- items accepted as immaterial — logged;
- items found manually;
- repeat issue categories;
- rule firing trend;
- review status summary;
- detection quality trend.

Use finance-friendly wording.

## Export

Create Excel export containing:

- open anomalies;
- reviewed anomalies;
- review decisions;
- manual flags;
- dashboard summary;
- rule list;
- ingestion comparison summary.

## Build order

Build in this order:

1. Repo structure.
2. Backend skeleton.
3. Frontend skeleton.
4. SQL schema migration.
5. Synthetic data generator.
6. Upload validation.
7. Staging/comparison.
8. Controlled ingestion.
9. Anomaly engine.
10. Review queue.
11. Learning loop.
12. Analytical review.
13. Manual flagging.
14. Rule management-lite.
15. Dashboard.
16. Excel export.
17. Documentation.
18. Demo script.

## Documentation

Create:

- `README.md`
- `docs/setup.md`
- `docs/requirements.md`
- `docs/data_dictionary.md`
- `docs/anomaly_rules.md`
- `docs/user_journey.md`
- `docs/demo_script.md`

## Final acceptance

The app is complete when the user can:

1. Run backend locally.
2. Run frontend locally.
3. Generate sample data.
4. Upload the June 2026 rolling extract.
5. See validation stop a deliberately invalid file.
6. Upload a valid file.
7. See comparison summary.
8. Approve ingestion.
9. Run anomaly engine.
10. Review items one by one.
11. Save outcome/action/reason.
12. See learning signals created.
13. Use analytical review to inspect a GL account.
14. See all postings.
15. Manually flag a missed issue.
16. See dashboard metrics.
17. Export Excel control pack.
18. Upload July 2026 rolling extract.
19. Confirm only new/amended lines are ingested.
20. Confirm previous review history is preserved.

Start by creating the repo structure, backend skeleton, frontend skeleton, SQL migration, and synthetic data generator. Then stop and tell the user exactly what setup/configuration they need to complete before you proceed further.

---

## 22. User Setup Checklist

At this stage, the user only needs to:

1. Create a GitHub repo.
2. Create a local folder.
3. Open the folder in Codex.
4. Paste the Codex prompt above.

Codex should then guide the user through any additional setup.

