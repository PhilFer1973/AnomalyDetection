import { Download, FileUp, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { ComparisonSummary, UploadValidationResponse, ValidationErrorRow } from "../api/types";
import StatusMessage from "../components/StatusMessage";

type StepKey = "validating" | "staging" | "ingesting" | "success";
type StepStatus = "waiting" | "running" | "done" | "error";
type ActiveActivity = {
  step: StepKey;
  text: string;
  startedAt: number;
};

const initialSteps: Record<StepKey, StepStatus> = {
  validating: "waiting",
  staging: "waiting",
  ingesting: "waiting",
  success: "waiting"
};

const stepLabels: Array<{ key: StepKey; label: string }> = [
  { key: "validating", label: "Validating" },
  { key: "staging", label: "Staging" },
  { key: "ingesting", label: "Ingesting" },
  { key: "success", label: "Success" }
];

export default function UploadGL() {
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<UploadValidationResponse | null>(null);
  const [comparison, setComparison] = useState<ComparisonSummary | null>(null);
  const [steps, setSteps] = useState(initialSteps);
  const [message, setMessage] = useState("");
  const [failureErrors, setFailureErrors] = useState<ValidationErrorRow[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [activeActivity, setActiveActivity] = useState<ActiveActivity | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!activeActivity) {
      setElapsedSeconds(0);
      return;
    }

    setElapsedSeconds(Math.floor((Date.now() - activeActivity.startedAt) / 1000));
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - activeActivity.startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeActivity]);

  async function handleUpload() {
    if (!file) {
      setMessage("Choose an Excel or CSV GL extract before uploading.");
      return;
    }

    setIsBusy(true);
    setValidation(null);
    setComparison(null);
    setFailureErrors([]);
    setMessage("");
    setSteps({ ...initialSteps, validating: "running" });
    setActiveActivity({
      step: "validating",
      text: "Reading the workbook and checking the GL extract structure. Large 36-month files can take a little while.",
      startedAt: Date.now()
    });

    try {
      const formData = new FormData();
      formData.append("file", file);
      const validationResponse = await apiClient.post<UploadValidationResponse>("/uploads/validate", formData);
      setValidation(validationResponse.data);

      if (validationResponse.data.status === "validation_failed" || !validationResponse.data.upload_id) {
        setFailureErrors(validationResponse.data.errors);
        setSteps({ ...initialSteps, validating: "error" });
        setActiveActivity(null);
        setMessage(validationResponse.data.message || "Validation failed. Correct the file and upload it again.");
        return;
      }

      setSteps({ ...initialSteps, validating: "done", staging: "running" });
      setActiveActivity({
        step: "staging",
        text: "Validation passed. Staging the GL rows so they can be compared with existing history.",
        startedAt: Date.now()
      });
      await apiClient.post(`/uploads/${validationResponse.data.upload_id}/stage`);
      setActiveActivity({
        step: "staging",
        text: "Comparing the staged extract with existing GL history to identify new, amended, unchanged and missing rows.",
        startedAt: Date.now()
      });
      const comparisonResponse = await apiClient.post<ComparisonSummary>(`/uploads/${validationResponse.data.upload_id}/compare`);
      setComparison(comparisonResponse.data);

      setSteps({ ...initialSteps, validating: "done", staging: "done", ingesting: "running" });
      setActiveActivity({
        step: "ingesting",
        text: "Ingesting only new and amended rows. Unchanged rows are left untouched.",
        startedAt: Date.now()
      });
      await apiClient.post(`/uploads/${validationResponse.data.upload_id}/ingest`);
      setActiveActivity({
        step: "ingesting",
        text: "Running finance-control checks and updating the review queue.",
        startedAt: Date.now()
      });
      await apiClient.post(`/anomalies/run`, null, { params: { upload_id: validationResponse.data.upload_id } });

      setSteps({ validating: "done", staging: "done", ingesting: "done", success: "done" });
      setActiveActivity(null);
      setMessage("Upload complete. New and amended rows have been ingested and the review queue has been updated.");
    } catch (error) {
      setSteps((current) => markRunningStepAsError(current));
      setActiveActivity(null);
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function exportTemplate() {
    try {
      const response = await apiClient.get<Blob>("/uploads/template", { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Upload_Template.xlsx";
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  const hasFailure = Object.values(steps).includes("error");
  const hasSuccess = steps.success === "done";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Upload GL extract</h2>
          <p className="mt-1 text-sm text-slate-600">Rolling 36 month history is recommended</p>
        </div>
        <button className="secondary-button" type="button" onClick={exportTemplate} disabled={isBusy}>
          <Download size={18} aria-hidden="true" />
          Export template
        </button>
      </div>

      <section className="panel">
        <div className="panel-body grid gap-3 lg:grid-cols-[1fr_auto]">
          <label className="block space-y-1 text-sm font-semibold text-slate-700">
            GL extract file
            <input
              className="block h-11 w-full rounded border bg-white px-3 py-2 text-sm"
              type="file"
              accept=".xlsx,.xlsm,.csv"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setMessage("");
                setFailureErrors([]);
                setSteps(initialSteps);
                setActiveActivity(null);
              }}
            />
          </label>
          <button className="primary-button h-11 self-end justify-center" type="button" onClick={handleUpload} disabled={isBusy}>
            {isBusy ? <UploadCloud size={18} aria-hidden="true" /> : <FileUp size={18} aria-hidden="true" />}
            Upload extract
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-body space-y-3">
          <div className="grid gap-2 md:grid-cols-4">
            {stepLabels.map((step) => (
              <div key={step.key} className={`rounded-2xl border px-3 py-3 ${stepClass(steps[step.key])}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide">{step.label}</p>
                  {steps[step.key] === "running" && <span className="upload-working-dot" aria-hidden="true" />}
                </div>
                <p className="mt-1 text-sm font-semibold">{stepText(steps[step.key])}</p>
                {steps[step.key] === "running" && <p className="mt-1 text-xs font-medium">Elapsed {formatElapsed(elapsedSeconds)}</p>}
              </div>
            ))}
          </div>

          {activeActivity && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-blue-900" role="status" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide">Working - {activeActivity.step}</p>
                  <p className="mt-1 text-sm font-semibold">{activeActivity.text}</p>
                </div>
                <p className="text-sm font-semibold">Elapsed {formatElapsed(elapsedSeconds)}</p>
              </div>
              <div className="upload-progress-track mt-3" aria-hidden="true">
                <span className="upload-progress-bar" />
              </div>
            </div>
          )}

          {message && <StatusMessage tone={hasFailure ? "error" : hasSuccess ? "success" : "info"}>{message}</StatusMessage>}

          {comparison && !hasFailure && (
            <div className="grid gap-2 md:grid-cols-4">
              <Summary label="New" value={comparison.new_lines} />
              <Summary label="Amended" value={comparison.amended_lines} />
              <Summary label="Unchanged" value={comparison.unchanged_lines} />
              <Summary label="Missing" value={comparison.missing_from_latest_extract} />
            </div>
          )}
        </div>
      </section>

      {failureErrors.length > 0 && (
        <section className="panel overflow-hidden">
          <div className="panel-header py-2">
            <h3 className="text-base font-semibold">Validation failure detail</h3>
          </div>
          <div className="max-h-72 overflow-y-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Column</th>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Suggested fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {failureErrors.slice(0, 50).map((error) => (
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
        </section>
      )}

      {validation && !hasFailure && (
        <p className="text-xs font-medium text-slate-500">
          File: {validation.file_name} · Rows: {validation.row_count.toLocaleString()} · Upload batch: {validation.upload_id}
        </p>
      )}
    </div>
  );
}

function markRunningStepAsError(current: Record<StepKey, StepStatus>) {
  const next = { ...current };
  const runningStep = stepLabels.find((step) => current[step.key] === "running");
  if (runningStep) {
    next[runningStep.key] = "error";
  }
  return next;
}

function stepClass(status: StepStatus) {
  if (status === "done") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (status === "running") {
    return "border-blue-200 bg-blue-50 text-blue-800 shadow-[0_10px_22px_rgba(59,108,255,0.12)]";
  }
  if (status === "error") {
    return "border-red-200 bg-red-50 text-red-800";
  }
  return "border-slate-200 bg-white/70 text-slate-500";
}

function stepText(status: StepStatus) {
  if (status === "done") {
    return "Complete";
  }
  if (status === "running") {
    return "In progress";
  }
  if (status === "error") {
    return "Failure";
  }
  return "Waiting";
}

function formatElapsed(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ink">{value.toLocaleString()}</p>
    </div>
  );
}
