export type ValidationErrorRow = {
  row_number: number | null;
  column_name: string | null;
  error_code: string;
  error_message: string;
  suggested_fix: string;
};

export type UploadValidationResponse = {
  upload_id: string | null;
  file_name: string;
  row_count: number;
  error_count: number;
  status: "validated" | "validation_failed";
  errors: ValidationErrorRow[];
  message: string;
};

export type ComparisonSummary = {
  upload_id: string;
  new_lines: number;
  amended_lines: number;
  unchanged_lines: number;
  missing_from_latest_extract: number;
};

export type ReviewQueueItem = {
  anomaly_id: string;
  anomaly_category: string;
  risk_score: number;
  risk_level: "Low" | "Medium" | "High";
  reason: string;
  suggested_action: string | null;
  status: string;
  entity_code: string;
  nominal_period: string;
  gl_account_code: string;
  gl_account_name: string;
  supplier_name: string | null;
  customer_name: string | null;
  signed_amount: number;
  narrative: string;
};

export type ReviewQueueResponse = {
  items: ReviewQueueItem[];
  total: number;
  limit: number;
  offset: number;
};

export type ReviewDetailItem = ReviewQueueItem & Record<string, unknown>;

export type DashboardSummary = {
  open_exceptions: number;
  confirmed_issues: number;
  items_found_manually: number;
  accepted_as_immaterial_logged: number;
};

export type DashboardTrends = {
  open_exceptions_by_month: Array<{ nominal_period: string; open_exceptions: number }>;
  confirmed_issues_by_month: Array<{ nominal_period: string; confirmed_issues: number }>;
  rule_firing_trend: Array<{ rule_name: string; item_count: number }>;
  detection_quality_trend: Array<{ outcome: string; item_count: number }>;
};

export type AnalyticalSummary = {
  entity_code: string;
  nominal_period: string;
  gl_account_code: string;
  prior_period: string;
  same_period_last_year: string;
  current_period_total: number;
  prior_period_total: number;
  same_period_last_year_total: number;
  movement_vs_prior: number;
  movement_vs_prior_pct: number | null;
  movement_vs_last_year: number;
  movement_vs_last_year_pct: number | null;
};

export type AnalyticalPosting = {
  id: string;
  entity_name?: string;
  journal_number: string;
  journal_line_number?: string | number;
  journal_date: string;
  source_system: string;
  posting_type?: string | null;
  user_id: string;
  gl_account_name?: string;
  supplier_name: string | null;
  customer_name: string | null;
  project_code: string | null;
  cost_centre: string | null;
  tax_code: string | null;
  invoice_number: string | null;
  debit_amount: number;
  credit_amount: number;
  signed_amount: number;
  vat_amount?: number;
  gross_amount?: number;
  attachment_indicator?: string | null;
  narrative: string;
  has_open_engine_flag: boolean;
};

export type AnomalyRule = {
  id: string;
  rule_name: string;
  rule_category: string;
  rule_description: string;
  rule_type: string;
  severity: "Low" | "Medium" | "High";
  base_score: number;
  active: boolean;
  parameters_json: Record<string, unknown>;
};
