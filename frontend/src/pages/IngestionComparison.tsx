import { CheckCircle2 } from "lucide-react";
import { useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { ComparisonSummary } from "../api/types";
import MetricTile from "../components/MetricTile";
import StatusMessage from "../components/StatusMessage";

export default function IngestionComparison() {
  const [uploadId, setUploadId] = useState("");
  const [summary, setSummary] = useState<ComparisonSummary | null>(null);
  const [message, setMessage] = useState("Enter an upload batch id to review the staged comparison.");
  const [isBusy, setIsBusy] = useState(false);

  async function loadSummary() {
    if (!uploadId.trim()) {
      setMessage("Enter an upload batch id first.");
      return;
    }
    setIsBusy(true);
    try {
      const response = await apiClient.get<ComparisonSummary>(`/uploads/${uploadId}/comparison-summary`);
      setSummary(response.data);
      setMessage("Comparison summary loaded.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function approveIngestion() {
    if (!uploadId.trim()) {
      return;
    }
    setIsBusy(true);
    try {
      await apiClient.post(`/uploads/${uploadId}/ingest`);
      setMessage("Ingestion approved for new and amended rows.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Ingestion comparison</p>
        <h2 className="mt-1 text-2xl font-semibold">Review staged upload before ingestion</h2>
      </div>
      <section className="panel">
        <div className="panel-body flex flex-wrap items-end gap-3">
          <label className="min-w-80 flex-1 space-y-1 text-sm font-medium text-slate-700">
            Upload batch id
            <input
              className="w-full rounded border border-slate-300 px-3 py-2"
              value={uploadId}
              onChange={(event) => setUploadId(event.target.value)}
              placeholder="Paste upload id"
            />
          </label>
          <button className="secondary-button" type="button" onClick={loadSummary} disabled={isBusy}>
            Load summary
          </button>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-4">
        <MetricTile label="New lines" value={summary?.new_lines ?? 0} tone="good" />
        <MetricTile label="Amended lines" value={summary?.amended_lines ?? 0} tone="control" />
        <MetricTile label="Unchanged lines" value={summary?.unchanged_lines ?? 0} />
        <MetricTile label="Missing from latest extract" value={summary?.missing_from_latest_extract ?? 0} tone="caution" />
      </section>
      <button className="primary-button" type="button" onClick={approveIngestion} disabled={isBusy || !summary}>
        <CheckCircle2 size={18} aria-hidden="true" />
        Approve ingestion
      </button>
      <StatusMessage>{message}</StatusMessage>
    </div>
  );
}
