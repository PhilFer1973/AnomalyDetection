create extension if not exists pgcrypto;

create table if not exists upload_batch (
    id uuid primary key default gen_random_uuid(),
    file_name text not null,
    file_type text not null,
    uploaded_at timestamptz not null default now(),
    uploaded_by text default 'local_user',
    status text not null check (status in ('uploaded', 'validation_failed', 'validated', 'compared', 'ingested', 'failed')),
    row_count integer,
    entity_codes text[],
    period_min text,
    period_max text,
    validation_error_count integer default 0,
    notes text
);

create table if not exists upload_validation_error (
    id uuid primary key default gen_random_uuid(),
    upload_batch_id uuid references upload_batch(id) on delete cascade,
    row_number integer,
    column_name text,
    error_code text,
    error_message text,
    suggested_fix text,
    created_at timestamptz default now()
);

create table if not exists gl_line_staging (
    id uuid primary key default gen_random_uuid(),
    upload_batch_id uuid references upload_batch(id) on delete cascade,
    row_number integer not null,
    raw_payload_json jsonb not null,
    business_key text not null,
    content_hash text not null,
    entity_code text not null,
    entity_name text not null,
    nominal_period text not null,
    period_month integer not null,
    period_year integer not null,
    period_start_date date not null,
    journal_number text not null,
    journal_line_number text not null,
    journal_date date not null,
    posting_datetime timestamptz not null,
    last_amended_datetime timestamptz null,
    source_system text not null,
    posting_type text not null,
    user_id text not null,
    gl_account_code text not null,
    gl_account_name text not null,
    account_type text not null,
    cost_centre text null,
    project_code text null,
    supplier_code text null,
    supplier_name text null,
    customer_code text null,
    customer_name text null,
    invoice_number text null,
    tax_code text null,
    debit_amount numeric(18,2) not null,
    credit_amount numeric(18,2) not null,
    signed_amount numeric(18,2) not null,
    vat_amount numeric(18,2) null,
    gross_amount numeric(18,2) null,
    narrative text not null,
    attachment_indicator text null,
    created_at timestamptz default now()
);

create table if not exists upload_reconciliation (
    id uuid primary key default gen_random_uuid(),
    upload_batch_id uuid references upload_batch(id) on delete cascade,
    entity_code text,
    nominal_period text,
    row_count integer,
    debit_total numeric(18,2),
    credit_total numeric(18,2),
    signed_total numeric(18,2),
    created_at timestamptz default now()
);

create table if not exists ingestion_comparison (
    id uuid primary key default gen_random_uuid(),
    upload_batch_id uuid references upload_batch(id) on delete cascade,
    staging_line_id uuid references gl_line_staging(id) on delete set null,
    business_key text not null,
    comparison_status text not null check (comparison_status in ('new', 'unchanged', 'amended', 'missing_from_latest_extract')),
    existing_gl_line_id uuid null,
    existing_content_hash text null,
    new_content_hash text null,
    created_at timestamptz default now()
);

create table if not exists gl_line (
    id uuid primary key default gen_random_uuid(),
    upload_batch_id uuid references upload_batch(id) on delete set null,
    source_staging_line_id uuid references gl_line_staging(id) on delete set null,
    business_key text not null,
    content_hash text not null,
    version_number integer not null default 1,
    is_active_version boolean not null default true,
    present_in_latest_extract boolean not null default true,
    entity_code text not null,
    entity_name text not null,
    nominal_period text not null,
    period_month integer not null,
    period_year integer not null,
    period_start_date date not null,
    journal_number text not null,
    journal_line_number text not null,
    journal_date date not null,
    posting_datetime timestamptz not null,
    last_amended_datetime timestamptz null,
    source_system text not null,
    posting_type text not null,
    user_id text not null,
    gl_account_code text not null,
    gl_account_name text not null,
    account_type text not null,
    cost_centre text null,
    project_code text null,
    supplier_code text null,
    supplier_name text null,
    customer_code text null,
    customer_name text null,
    invoice_number text null,
    tax_code text null,
    debit_amount numeric(18,2) not null,
    credit_amount numeric(18,2) not null,
    signed_amount numeric(18,2) not null,
    vat_amount numeric(18,2) null,
    gross_amount numeric(18,2) null,
    narrative text not null,
    attachment_indicator text null,
    created_at timestamptz default now()
);

do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conname = 'ingestion_comparison_existing_gl_line_fk'
    ) then
        alter table ingestion_comparison
            add constraint ingestion_comparison_existing_gl_line_fk
            foreign key (existing_gl_line_id) references gl_line(id) on delete set null;
    end if;
end $$;

create table if not exists anomaly_rule (
    id uuid primary key default gen_random_uuid(),
    rule_name text not null,
    rule_category text not null,
    rule_description text not null,
    rule_type text not null unique,
    severity text not null check (severity in ('Low', 'Medium', 'High')),
    base_score integer not null check (base_score between 0 and 100),
    active boolean not null default true,
    parameters_json jsonb not null default '{}'::jsonb,
    created_by text default 'system',
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    version_number integer not null default 1
);

create table if not exists anomaly_result (
    id uuid primary key default gen_random_uuid(),
    gl_line_id uuid references gl_line(id) on delete cascade,
    upload_batch_id uuid references upload_batch(id) on delete set null,
    rule_id uuid references anomaly_rule(id) on delete set null,
    anomaly_category text not null,
    risk_score integer not null check (risk_score between 0 and 100),
    risk_level text not null check (risk_level in ('Low', 'Medium', 'High')),
    reason text not null,
    evidence_json jsonb not null default '{}'::jsonb,
    suggested_action text null,
    status text not null default 'Open' check (status in ('Open', 'Reviewed', 'Pending', 'Closed')),
    created_at timestamptz default now()
);

create table if not exists review_decision (
    id uuid primary key default gen_random_uuid(),
    anomaly_result_id uuid references anomaly_result(id) on delete cascade,
    gl_line_id uuid references gl_line(id) on delete cascade,
    reviewed_at timestamptz default now(),
    reviewed_by text default 'local_user',
    outcome text not null,
    action_taken text not null,
    review_reason text not null,
    additional_notes text null,
    should_affect_learning boolean not null default true,
    learning_weight integer default 1,
    closed_status text not null default 'Closed'
);

create table if not exists manual_review_flag (
    id uuid primary key default gen_random_uuid(),
    gl_line_id uuid references gl_line(id) on delete cascade,
    entity_code text not null,
    nominal_period text not null,
    gl_account_code text not null,
    flag_category text not null,
    flag_reason text not null,
    action_taken text not null,
    created_by text default 'local_user',
    created_at timestamptz default now()
);

create table if not exists learning_signal (
    id uuid primary key default gen_random_uuid(),
    source_type text not null check (source_type in ('engine_review', 'manual_flag')),
    source_id uuid not null,
    signal_category text not null,
    feature_key text not null,
    feature_value text not null,
    score_adjustment integer not null,
    explanation text not null,
    effective_from timestamptz default now(),
    active boolean not null default true,
    created_at timestamptz default now()
);

create table if not exists analytical_review_session (
    id uuid primary key default gen_random_uuid(),
    entity_code text not null,
    nominal_period text not null,
    gl_account_code text not null,
    prior_period text not null,
    same_period_last_year text not null,
    current_period_total numeric(18,2),
    prior_period_total numeric(18,2),
    same_period_last_year_total numeric(18,2),
    movement_vs_prior numeric(18,2),
    movement_vs_prior_pct numeric(18,4),
    movement_vs_last_year numeric(18,2),
    movement_vs_last_year_pct numeric(18,4),
    review_status text default 'Not started',
    review_notes text null,
    created_at timestamptz default now()
);

create table if not exists synthetic_truth_label (
    id uuid primary key default gen_random_uuid(),
    gl_line_business_key text not null,
    is_injected_anomaly boolean not null,
    injected_anomaly_category text null,
    expected_detection_rule text null,
    expected_action text null,
    notes text null,
    created_at timestamptz default now()
);

create index if not exists idx_upload_batch_uploaded_at on upload_batch(uploaded_at desc);
create index if not exists idx_upload_validation_error_batch on upload_validation_error(upload_batch_id);

create index if not exists idx_gl_line_staging_batch on gl_line_staging(upload_batch_id);
create index if not exists idx_gl_line_staging_business_key on gl_line_staging(business_key);
create index if not exists idx_gl_line_staging_content_hash on gl_line_staging(content_hash);

create index if not exists idx_upload_reconciliation_batch_period on upload_reconciliation(upload_batch_id, entity_code, nominal_period);

create index if not exists idx_ingestion_comparison_batch_status on ingestion_comparison(upload_batch_id, comparison_status);
create index if not exists idx_ingestion_comparison_business_key on ingestion_comparison(business_key);

create index if not exists idx_gl_line_business_key on gl_line(business_key);
create index if not exists idx_gl_line_content_hash on gl_line(content_hash);
create index if not exists idx_gl_line_entity_period on gl_line(entity_code, nominal_period);
create index if not exists idx_gl_line_entity_account_period on gl_line(entity_code, gl_account_code, nominal_period);
create index if not exists idx_gl_line_supplier_code on gl_line(supplier_code);
create index if not exists idx_gl_line_invoice_number on gl_line(invoice_number);
create index if not exists idx_gl_line_active_latest on gl_line(is_active_version, present_in_latest_extract);

create index if not exists idx_anomaly_rule_active on anomaly_rule(active);
create index if not exists idx_anomaly_result_status on anomaly_result(status);
create index if not exists idx_anomaly_result_upload on anomaly_result(upload_batch_id);
create index if not exists idx_anomaly_result_gl_line on anomaly_result(gl_line_id);

create index if not exists idx_review_decision_anomaly on review_decision(anomaly_result_id);
create index if not exists idx_manual_review_flag_period on manual_review_flag(entity_code, nominal_period, gl_account_code);
create index if not exists idx_learning_signal_feature on learning_signal(feature_key, feature_value, active);
create index if not exists idx_analytical_review_session_selection on analytical_review_session(entity_code, nominal_period, gl_account_code);

insert into anomaly_rule (
    rule_name,
    rule_category,
    rule_description,
    rule_type,
    severity,
    base_score,
    parameters_json
) values
    ('Wrong GL account', 'Coding quality', 'Checks whether supplier, narrative and account combination suggests a coding issue.', 'wrong_gl_account', 'High', 80, '{"keywords": ["train", "flight", "hotel", "laptop", "server"]}'::jsonb),
    ('P&L category mismatch', 'Coding quality', 'Flags postings where the narrative points to a different P&L category.', 'pl_category_mismatch', 'Medium', 65, '{"account_groups": ["Travel", "Subsistence", "Client Entertaining", "Staff Entertaining"]}'::jsonb),
    ('VAT/client entertaining', 'Tax and policy', 'Flags recoverable VAT on client entertaining for review.', 'vat_client_entertaining', 'High', 85, '{"entertaining_accounts": ["7020"], "recoverable_tax_codes": ["VAT20"]}'::jsonb),
    ('Tax disallowables', 'Tax and policy', 'Flags missing or unusual tax codes on accounts requiring review.', 'tax_disallowables', 'Medium', 60, '{"missing_tax_review": true}'::jsonb),
    ('Unusual amount', 'Value review', 'Flags unusual value for supplier, account and entity.', 'unusual_amount', 'Medium', 65, '{"z_score_threshold": 3, "minimum_amount": 1000}'::jsonb),
    ('Duplicate posting', 'Duplicate or reversal', 'Checks duplicate and near-duplicate invoices or postings.', 'duplicate_posting', 'High', 80, '{"near_duplicate_days": 14}'::jsonb),
    ('Vague description', 'Support quality', 'Flags vague narratives that do not explain the posting.', 'vague_description', 'Medium', 55, '{"keywords": ["misc", "journal", "adjustment"]}'::jsonb),
    ('Manual journal to control account', 'Manual journal review', 'Flags manual journals posted directly to control accounts.', 'period_end_manual_journal', 'Medium', 75, '{"account_name_contains": "Control"}'::jsonb),
    ('Dormant account', 'Account governance', 'Flags postings to dormant or legacy accounts.', 'dormant_account', 'High', 75, '{"dormant_accounts": ["7999"]}'::jsonb),
    ('Capex-to-expense', 'Capitalisation review', 'Flags capital items posted to expense accounts.', 'capex_to_expense', 'High', 80, '{"capex_keywords": ["laptop", "server", "furniture"]}'::jsonb),
    ('Prepayment/accrual candidate', 'Cut-off review', 'Flags annual or future-period costs that may need prepayment or accrual review.', 'prepayment_accrual_candidate', 'Medium', 65, '{"keywords": ["annual", "upfront", "12 months"]}'::jsonb),
    ('Supplier/account relationship mismatch', 'Supplier relationship review', 'Flags suppliers posted to unusual GL accounts.', 'supplier_account_relationship', 'Medium', 70, '{"minimum_history_count": 5}'::jsonb),
    ('Narrative/account mismatch', 'Coding quality', 'Flags narrative wording inconsistent with the GL account.', 'narrative_account_mismatch', 'Medium', 70, '{"keyword_account_map": {"train fare": "7000", "flight": "7000", "taxi": "7000", "laptop": "8200"}}'::jsonb)
on conflict (rule_type) do nothing;

update anomaly_rule
set active = false
where rule_type = 'supplier_account_relationship'
    and created_by = 'system';
