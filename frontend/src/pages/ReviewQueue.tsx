import { ChevronLeft, ChevronRight, ListChecks, RefreshCw, Save, Sparkles } from "lucide-react";
import { type CSSProperties, useCallback, useEffect, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { ReviewDetailItem, ReviewQueueItem, ReviewQueueResponse } from "../api/types";
import StatusMessage from "../components/StatusMessage";
import type { ReviewAction, ReviewOutcome } from "../types";
import { formatCurrency } from "../utils/format";

const pageSize = 10;

const outcomes: ReviewOutcome[] = [
  "Correct posting - no issue",
  "Genuine error - correction needed",
  "Unusual but acceptable",
  "Policy or tax issue",
  "Duplicate or reversal issue",
  "Insufficient support or explanation",
  "Needs further review"
];

const actions: ReviewAction[] = [
  "No action required",
  "Correction to be made",
  "Corrected",
  "Accepted as immaterial - logged",
  "Escalated",
  "Awaiting support",
  "Rule added or amended"
];

export default function ReviewQueue() {
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [riskLevel, setRiskLevel] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [entity, setEntity] = useState("");
  const [period, setPeriod] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [selectedItem, setSelectedItem] = useState<ReviewDetailItem | null>(null);
  const [outcome, setOutcome] = useState<ReviewOutcome>("Genuine error - correction needed");
  const [action, setAction] = useState<ReviewAction>("Correction to be made");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadQueue = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<ReviewQueueResponse>("/review-queue", {
        params: {
          limit: pageSize,
          offset: (page - 1) * pageSize,
          risk_level: riskLevel || undefined,
          status: status || undefined,
          category: category || undefined,
          entity: entity || undefined,
          period: period || undefined
        }
      });
      setItems(response.data.items);
      setTotal(response.data.total);
      setMessage(response.data.total ? "Review queue loaded." : "No review items match the current filters.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [category, entity, page, period, riskLevel, status]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function selectReviewItem(anomalyId: string) {
    setSelectedId(anomalyId);
    setIsDetailLoading(true);
    try {
      const response = await apiClient.get<ReviewDetailItem>(`/review-queue/${anomalyId}`);
      setSelectedItem(response.data);
      setReason("");
      setOutcome("Genuine error - correction needed");
      setAction("Correction to be made");
      setMessage("Review item ready. Outcome, action and reason are required.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function selectNextItem() {
    setIsDetailLoading(true);
    try {
      const response = await apiClient.get<ReviewQueueItem | { status: string }>("/review-queue/next", {
        params: {
          risk_level: riskLevel || undefined,
          category: category || undefined,
          entity: entity || undefined,
          period: period || undefined
        }
      });
      if ("anomaly_id" in response.data) {
        await selectReviewItem(response.data.anomaly_id);
        return;
      }
      setSelectedId("");
      setSelectedItem(null);
      setMessage("No open review item matches the current filters.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function saveDecision() {
    if (!selectedItem) {
      setMessage("Select a review item first.");
      return;
    }
    if (!reason.trim()) {
      setMessage("Reason is mandatory for every reviewed item.");
      return;
    }

    setIsSaving(true);
    try {
      await apiClient.post(`/review-queue/${selectedItem.anomaly_id}/decision`, {
        outcome,
        action_taken: action,
        review_reason: reason,
        should_affect_learning: true,
        learning_weight: 1
      });
      setReason("");
      setSelectedId("");
      setSelectedItem(null);
      setMessage("Decision saved. Queue refreshed and learning signal considered.");
      await loadQueue();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function resetToFirstPage() {
    setPage(1);
    setSelectedId("");
    setSelectedItem(null);
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstShown = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastShown = Math.min(page * pageSize, total);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Review queue</p>
          <h2 className="mt-1 text-2xl font-semibold">Single-screen exception workbench</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Open exceptions requiring finance outcome, action and reason.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="primary-button" type="button" onClick={selectNextItem} disabled={isDetailLoading || isLoading}>
            <ListChecks size={18} aria-hidden="true" />
            Select next item
          </button>
          <button className="secondary-button" type="button" onClick={loadQueue} disabled={isLoading}>
            <RefreshCw size={18} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {message && <StatusMessage tone={message.includes("saved") ? "success" : "warning"}>{message}</StatusMessage>}

      <section className="panel">
        <div className="panel-body grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Risk
            <select
              className="w-full rounded border px-3 py-2"
              value={riskLevel}
              onChange={(event) => {
                setRiskLevel(event.target.value);
                resetToFirstPage();
              }}
            >
              <option value="">All risk levels</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Status
            <select
              className="w-full rounded border px-3 py-2"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                resetToFirstPage();
              }}
            >
              <option value="">Open and pending</option>
              <option>Open</option>
              <option>Pending</option>
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Entity
            <input
              className="w-full rounded border px-3 py-2"
              value={entity}
              onChange={(event) => {
                setEntity(event.target.value.trim().toUpperCase());
                resetToFirstPage();
              }}
              placeholder="ENT01"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Period
            <input
              className="w-full rounded border px-3 py-2"
              value={period}
              onChange={(event) => {
                setPeriod(event.target.value.trim());
                resetToFirstPage();
              }}
              placeholder="06/2026"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
            Category
            <input
              className="w-full rounded border px-3 py-2"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                resetToFirstPage();
              }}
              placeholder="VAT/client entertaining"
            />
          </label>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(24rem,0.75fr)]">
        <div className="panel overflow-hidden">
          <div className="panel-header flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">Open review items</h3>
              <p className="text-xs font-medium text-slate-500">Items awaiting finance review.</p>
            </div>
            <p className="text-sm font-semibold text-slate-600">
              Showing {firstShown}-{lastShown} of {total.toLocaleString()}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="w-24 px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">GL account</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Narrative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-slate-600" colSpan={7}>
                      No open review items are loaded.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const isSelected = item.anomaly_id === selectedId;
                    return (
                      <tr
                        key={item.anomaly_id}
                        className={`cursor-pointer ${isSelected ? "bg-blue-50/90 shadow-[inset_4px_0_0_rgba(59,108,255,0.78)]" : ""}`}
                        tabIndex={0}
                        onClick={() => void selectReviewItem(item.anomaly_id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            void selectReviewItem(item.anomaly_id);
                          }
                        }}
                      >
                        <td className="w-24 px-4 py-3">
                          <RiskBadge level={item.risk_level} score={item.risk_score} />
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">{item.anomaly_category}</td>
                        <td className="px-4 py-3">{item.entity_code}</td>
                        <td className="px-4 py-3">{item.nominal_period}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{item.gl_account_code}</p>
                          <p className="max-w-40 truncate text-xs text-slate-500">{item.gl_account_name}</p>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{formatCurrency(Number(item.signed_amount))}</td>
                        <td className="max-w-sm px-4 py-3 text-slate-600">{item.narrative}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3">
            <p className="text-sm font-medium text-slate-600">
              Page {page.toLocaleString()} of {totalPages.toLocaleString()}
            </p>
            <div className="flex gap-2">
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setPage((currentPage) => Math.max(1, currentPage - 1));
                  setSelectedId("");
                  setSelectedItem(null);
                }}
                disabled={isLoading || page <= 1}
              >
                <ChevronLeft size={18} aria-hidden="true" />
                Previous
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setPage((currentPage) => Math.min(totalPages, currentPage + 1));
                  setSelectedId("");
                  setSelectedItem(null);
                }}
                disabled={isLoading || page >= totalPages}
              >
                Next
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <aside className="panel xl:sticky xl:top-4 xl:self-start">
          <div className="panel-header flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">Decision panel</h3>
              <p className="text-xs font-medium text-slate-500">Finance judgement remains with the reviewer.</p>
            </div>
            <span className="metric-icon" style={{ "--metric-icon-color": "#5b6cff", "--metric-glow": "linear-gradient(135deg, rgba(59,108,255,0.16), rgba(123,92,255,0.18))", "--metric-shadow": "rgba(91,108,255,0.2)" } as CSSProperties}>
              <Sparkles size={18} aria-hidden="true" />
            </span>
          </div>

          {selectedItem ? (
            <div className="panel-body space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={selectedItem.risk_level} score={selectedItem.risk_score} />
                <span className="rounded-full border border-blue-100 bg-blue-50/90 px-3 py-1 text-xs font-semibold text-blue-700">{selectedItem.anomaly_category}</span>
                <span className="rounded-full border border-violet-100 bg-violet-50/90 px-3 py-1 text-xs font-semibold text-violet-700">{selectedItem.status}</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Detail label="Entity" value={String(selectedItem.entity_code)} />
                <Detail label="Period" value={String(selectedItem.nominal_period)} />
                <Detail label="GL account" value={`${selectedItem.gl_account_code} - ${selectedItem.gl_account_name}`} />
                <Detail label="Amount" value={formatCurrency(Number(selectedItem.signed_amount))} />
                <Detail label="Supplier" value={String(selectedItem.supplier_name ?? "-")} />
                <Detail label="Customer" value={String(selectedItem.customer_name ?? "-")} />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/72 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why flagged</p>
                <p className="mt-1 text-sm leading-6 text-slate-800">{selectedItem.reason}</p>
                {selectedItem.suggested_action && (
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    <span className="font-semibold text-slate-800">Suggested action: </span>
                    {selectedItem.suggested_action}
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">Outcome</p>
                <div className="flex flex-wrap gap-2">
                  {outcomes.map((option) => (
                    <DecisionPill key={option} active={option === outcome} onClick={() => setOutcome(option)}>
                      {option}
                    </DecisionPill>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">Action</p>
                <div className="flex flex-wrap gap-2">
                  {actions.map((option) => (
                    <DecisionPill key={option} active={option === action} onClick={() => setAction(option)}>
                      {option}
                    </DecisionPill>
                  ))}
                </div>
              </div>

              <label className="block space-y-2 text-sm font-semibold text-slate-700">
                Reason
                <textarea
                  className="min-h-28 w-full rounded-2xl border px-3 py-2 text-sm leading-6"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Record the finance reason for this outcome and action."
                />
              </label>

              <button className="primary-button w-full justify-center" type="button" onClick={saveDecision} disabled={isSaving || isDetailLoading}>
                <Save size={18} aria-hidden="true" />
                Submit decision
              </button>
            </div>
          ) : (
            <div className="panel-body">
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white/62 p-5 text-sm leading-6 text-slate-600">
                {isDetailLoading ? "Loading review detail..." : "No exception selected."}
              </div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/66 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function RiskBadge({ level, score }: { level: ReviewQueueItem["risk_level"]; score: number }) {
  const classes = {
    High: "border-rose-200 bg-rose-50 text-rose-700",
    Medium: "border-amber-200 bg-amber-50 text-amber-700",
    Low: "border-emerald-200 bg-emerald-50 text-emerald-700"
  }[level];

  return <span className={`inline-flex min-w-16 items-center justify-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${classes}`}>{level} {score}</span>;
}

function DecisionPill({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? "border-transparent bg-gradient-to-r from-[#3b6cff] to-[#7b5cff] text-white shadow-[0_10px_22px_rgba(91,108,255,0.24)]"
          : "border-slate-200 bg-white/78 text-slate-600 hover:border-blue-200 hover:text-blue-700"
      }`}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
