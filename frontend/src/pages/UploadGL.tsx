import { FileUp, GitCompareArrows, PlayCircle, UploadCloud } from "lucide-react";
import { useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { ComparisonSummary, UploadValidationResponse } from "../api/types";
import StatusMessage from "../components/StatusMessage";

const requiredColumns = [
  "entity_code",
  "entity_name",
  "nominal_period",
  "journal_number",
  "journal_line_number",
  "journal_date",
  "posting_datetime",
  "source_system",
  "posting_type",
  "user_id",
  "gl_account_code",
  "gl_account_name",
  "account_type",
  "debit_amount",
  "credit_amount",
  "narrative"
];

export default function UploadGL() {
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<UploadValidationResponse | null>(null);
  const [comparison, setComparison] = useState<ComparisonSummary | null>(null);
  const [message, setMessage] = useState("Choose the rolling 36-month GL extract and validate it before staging.");
  const [isBusy, setIsBusy] = useState(false);

  async function handleValidate() {
    if (!file) {
      setMessage("Choose an Excel or CSV GL extract before validating.");
      return;
    }

    setIsBusy(true);
    setComparison(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await apiClient.post<UploadValidationResponse>("/uploads/validate", formData);
      setValidation(response.data);
      setMessage(response.data.message);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleStageAndCompare() {
    if (!validation?.upload_id) {
      setMessage("Validation has not created an upload batch yet. Supabase is required before staging.");
      return;
    }

    setIsBusy(true);
    try {
      await apiClient.post(`/uploads/${validation.upload_id}/stage`);
      const response = await apiClient.post<ComparisonSummary>(`/uploads/${validation.upload_id}/compare`);
      setComparison(response.data);
      setMessage("Comparison complete. Review the delta before approving ingestion.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleApproveIngestion() {
    if (!validation?.upload_id) {
      return;
    }

    setIsBusy(true);
    try {
      await apiClient.post(`/uploads/${validation.upload_id}/ingest`);
      setMessage("Ingestion approved. Only new and amended rows have been added.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Upload GL</p>
        <h2 className="mt-1 text-2xl font-semibold">Validate a rolling 36-month extract</h2>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">File validation</h3>
        </div>
        <div className="panel-body space-y-4">
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            GL extract file
            <input
              className="block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm"
              type="file"
              accept=".xlsx,.xlsm,.csv"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="primary-button" type="button" onClick={handleValidate} disabled={isBusy}>
              <FileUp size={18} aria-hidden="true" />
              Validate upload
            </button>
            <button className="secondary-button" type="button" onClick={handleStageAndCompare} disabled={isBusy}>
              <GitCompareArrows size={18} aria-hidden="true" />
              Stage and compare
            </button>
            <button className="secondary-button" type="button" onClick={handleApproveIngestion} disabled={isBusy}>
              <UploadCloud size={18} aria-hidden="true" />
              Approve ingestion
            </button>
          </div>
          <StatusMessage tone={validation?.status === "validation_failed" ? "error" : "info"}>{message}</StatusMessage>
        </div>
      </section>

      {validation && (
        <section className="panel overflow-hidden">
          <div className="panel-header flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold">Validation result</h3>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold uppercase text-slate-600">
              {validation.status.replace("_", " ")}
            </span>
          </div>
          <div className="panel-body grid gap-4 md:grid-cols-4">
            <div>
              <p className="text-sm text-slate-500">Rows</p>
              <p className="text-xl font-semibold">{validation.row_count.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Errors</p>
              <p className="text-xl font-semibold">{validation.error_count.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Upload batch</p>
              <p className="break-all text-sm font-semibold">{validation.upload_id ?? "Not staged"}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">File</p>
              <p className="break-all text-sm font-semibold">{validation.file_name}</p>
            </div>
          </div>
          {validation.errors.length > 0 && (
            <div className="overflow-x-auto border-t border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Row</th>
                    <th className="px-4 py-3">Column</th>
                    <th className="px-4 py-3">Issue</th>
                    <th className="px-4 py-3">Suggested fix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validation.errors.slice(0, 20).map((error) => (
                    <tr key={`${error.row_number}-${error.column_name}-${error.error_code}`}>
                      <td className="px-4 py-3">{error.row_number ?? "-"}</td>
                      <td className="px-4 py-3">{error.column_name ?? "-"}</td>
                      <td className="px-4 py-3">{error.error_message}</td>
                      <td className="px-4 py-3">{error.suggested_fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {comparison && (
        <section className="panel">
          <div className="panel-header">
            <h3 className="text-base font-semibold">Comparison summary</h3>
          </div>
          <div className="panel-body grid gap-4 md:grid-cols-4">
            <Summary label="New lines" value={comparison.new_lines} />
            <Summary label="Amended lines" value={comparison.amended_lines} />
            <Summary label="Unchanged lines" value={comparison.unchanged_lines} />
            <Summary label="Missing from latest extract" value={comparison.missing_from_latest_extract} />
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Required columns</h3>
        </div>
        <div className="panel-body">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {requiredColumns.map((column) => (
              <span key={column} className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-700">
                {column}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-slate-200 bg-slate-50 px-4 py-3">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value.toLocaleString()}</p>
    </div>
  );
}
