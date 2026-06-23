import { ChevronLeft, ChevronRight, RefreshCw, Save } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { LatestContext, ReviewDetailItem, ReviewQueueItem, ReviewQueueResponse } from "../api/types";
import type { ReviewAction, ReviewOutcome } from "../types";
import { formatCurrency } from "../utils/format";

const pageSize = 10;
const categoryOptions = [
  "VAT/client entertaining",
  "Narrative/account mismatch",
  "Manual journal to control account",
  "Unusual amount",
  "Tax disallowables",
  "Vague description",
  "Capex-to-expense",
  "Prepayment/accrual candidate",
  "Dormant account",
  "Duplicate posting",
  "P&L category mismatch"
];

type DecisionOption = {
  id: string;
  label: string;
  outcome: ReviewOutcome;
  action: ReviewAction;
};

const decisionOptions: DecisionOption[] = [
  {
    id: "no_issue",
    label: "No issue - leave as posted",
    outcome: "Correct posting - no issue",
    action: "No action required"
  },
  {
    id: "correction_needed",
    label: "Error - correction needed",
    outcome: "Genuine error - correction needed",
    action: "Correction to be made"
  },
  {
    id: "tax_policy_issue",
    label: "Tax or policy issue - correction needed",
    outcome: "Policy or tax issue",
    action: "Correction to be made"
  },
  {
    id: "awaiting_support",
    label: "Awaiting support or explanation",
    outcome: "Insufficient support or explanation",
    action: "Awaiting support"
  },
  {
    id: "escalate",
    label: "Escalate for finance review",
    outcome: "Needs further review",
    action: "Escalated"
  },
  {
    id: "unusual_acceptable",
    label: "Unusual but acceptable - log reason",
    outcome: "Unusual but acceptable",
    action: "No action required"
  },
  {
    id: "corrected",
    label: "Correction already made",
    outcome: "Genuine error - correction needed",
    action: "Corrected"
  },
  {
    id: "rule_update",
    label: "Rule added or amended",
    outcome: "Correct posting - no issue",
    action: "Rule added or amended"
  }
];

type FieldErrors = {
  decision?: boolean;
  reason?: boolean;
};

export default function ReviewQueue() {
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [riskLevel, setRiskLevel] = useState("");
  const [category, setCategory] = useState("");
  const [entity, setEntity] = useState("");
  const [period, setPeriod] = useState("");
  const [latestPeriod, setLatestPeriod] = useState("");
  const [contextReady, setContextReady] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [selectedItem, setSelectedItem] = useState<ReviewDetailItem | null>(null);
  const [decisionId, setDecisionId] = useState("");
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadQueue = useCallback(
    async () => {
      setIsLoading(true);
      try {
        const response = await apiClient.get<ReviewQueueResponse>("/review-queue", {
          params: {
            limit: pageSize,
            offset: (page - 1) * pageSize,
            risk_level: riskLevel || undefined,
            category: category || undefined,
            entity: entity || undefined,
            period: period || undefined
          }
        });
        setItems(response.data.items);
        setTotal(response.data.total);
        setMessage("");
      } catch (error) {
        setMessage(errorMessage(error));
      } finally {
        setIsLoading(false);
      }
    },
    [category, entity, page, period, riskLevel]
  );

  useEffect(() => {
    async function loadLatestContext() {
      try {
        const response = await apiClient.get<LatestContext>("/dashboard/latest-context");
        const nextPeriod = response.data.latest_nominal_period ?? "";
        setLatestPeriod(nextPeriod);
        setPeriod((current) => current || nextPeriod);
      } catch (error) {
        setMessage(errorMessage(error));
      } finally {
        setContextReady(true);
      }
    }

    void loadLatestContext();
  }, []);

  useEffect(() => {
    if (contextReady) {
      void loadQueue();
    }
  }, [contextReady, loadQueue]);

  async function selectReviewItem(anomalyId: string) {
    setSelectedId(anomalyId);
    setIsDetailLoading(true);
    try {
      const response = await apiClient.get<ReviewDetailItem>(`/review-queue/${anomalyId}`);
      setSelectedItem(response.data);
      setDecisionId("");
      setReason("");
      setFieldErrors({});
      setMessage("");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function saveDecision() {
    if (!selectedItem) {
      return;
    }

    const nextErrors: FieldErrors = {
      decision: !decisionId,
      reason: !reason.trim()
    };
    setFieldErrors(nextErrors);

    if (nextErrors.decision || nextErrors.reason) {
      return;
    }

    const selectedDecision = decisionOptions.find((option) => option.id === decisionId);
    if (!selectedDecision) {
      setFieldErrors({ decision: true });
      return;
    }

    setIsSaving(true);
    try {
      await apiClient.post(`/review-queue/${selectedItem.anomaly_id}/decision`, {
        outcome: selectedDecision.outcome,
        action_taken: selectedDecision.action,
        review_reason: reason,
        should_affect_learning: true,
        learning_weight: 1
      });
      setReason("");
      setDecisionId("");
      setSelectedId("");
      setSelectedItem(null);
      setFieldErrors({});
      await loadQueue();
      setMessage("");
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
    setFieldErrors({});
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstShown = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastShown = Math.min(page * pageSize, total);

  return (
    <div className="flex h-[calc(100vh-3.25rem)] min-h-0 flex-col gap-3 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Exception review - select an exception, categorise and provide a reason</h2>
        <button className="secondary-button" type="button" onClick={() => loadQueue()} disabled={isLoading}>
          <RefreshCw size={18} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="panel-body grid gap-2 py-2 md:grid-cols-2 xl:grid-cols-[0.8fr_0.9fr_0.9fr_1.6fr]">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Risk
            <select
              className="h-9 w-full rounded border px-3 text-sm"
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
            Entity
            <input
              className="h-9 w-full rounded border px-3 text-sm"
              value={entity}
              onChange={(event) => {
                setEntity(event.target.value.trim().toUpperCase());
                resetToFirstPage();
              }}
              placeholder="All entities"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Period
            <input
              className="h-9 w-full rounded border px-3 text-sm"
              value={period}
              onChange={(event) => {
                setPeriod(event.target.value.trim());
                resetToFirstPage();
              }}
              placeholder={latestPeriod ? `Latest ${latestPeriod}` : "MM/YYYY"}
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Issue type
            <select
              className="h-9 w-full rounded border px-3 text-sm"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                resetToFirstPage();
              }}
            >
              <option value="">All issue types</option>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {message && <p className="-mt-1 text-xs font-semibold text-rose-700">{message}</p>}

      <section className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1.58fr)_minmax(21rem,0.58fr)]">
        <div className="panel flex min-h-0 flex-col overflow-hidden">
          <div className="panel-header flex flex-wrap items-center justify-between gap-3 py-2">
            <h3 className="text-base font-semibold">Open review items</h3>
            <p className="text-sm font-semibold text-slate-600">
              Showing {firstShown}-{lastShown} of {total.toLocaleString()}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="w-24 px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Journal</th>
                  <th className="px-4 py-3">GL account</th>
                  <th className="px-4 py-3">Tax / invoice</th>
                  <th className="px-4 py-3">Party</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Narrative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-slate-600" colSpan={8}>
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
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{item.journal_number}</p>
                          <p className="text-xs text-slate-500">
                            {item.journal_date} · {item.source_system} · {item.user_id}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{item.gl_account_code}</p>
                          <p className="max-w-40 truncate text-xs text-slate-500">{item.gl_account_name}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{item.tax_code ?? "-"}</p>
                          <p className="text-xs text-slate-500">{item.invoice_number ?? "No invoice"}</p>
                        </td>
                        <td className="px-4 py-3">{partyName(item)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">{money(item.signed_amount)}</td>
                        <td className="max-w-sm px-4 py-3 text-slate-600">{item.narrative}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-2">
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

        <aside className="panel flex min-h-0 flex-col overflow-hidden">
          <div className="panel-header py-2">
            <h3 className="text-base font-semibold">Issue and decision</h3>
          </div>

          {selectedItem ? (
            <div className="panel-body min-h-0 flex-1 space-y-2 overflow-hidden">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={selectedItem.risk_level} score={selectedItem.risk_score} />
                <span className="rounded-full border border-blue-100 bg-blue-50/90 px-3 py-1 text-xs font-semibold text-blue-700">{selectedItem.anomaly_category}</span>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white/72 p-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why flagged</p>
                <p className="mt-1 text-sm leading-5 text-slate-800">{selectedItem.reason}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <ReviewChip label="tax code" value={textValue(selectedItem.tax_code)} />
                <ReviewChip label="gl account code" value={selectedItem.gl_account_code} />
              </div>

              <label className="block space-y-1 text-sm font-semibold text-slate-700">
                Decision
                <select
                  className={`w-full rounded-2xl border px-3 py-2 text-sm ${fieldErrors.decision ? "border-red-400 bg-red-50/80" : ""}`}
                  value={decisionId}
                  onChange={(event) => {
                    setDecisionId(event.target.value);
                    setFieldErrors((current) => ({ ...current, decision: false }));
                  }}
                >
                  <option value="">Select decision</option>
                  {decisionOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.decision && <span className="text-xs font-semibold text-rose-700">Decision required.</span>}
              </label>

              <label className="block space-y-1 text-sm font-semibold text-slate-700">
                Reason
                <textarea
                  className={`min-h-20 w-full rounded-2xl border px-3 py-2 text-sm leading-5 ${fieldErrors.reason ? "border-red-400 bg-red-50/80" : ""}`}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setFieldErrors((current) => ({ ...current, reason: false }));
                  }}
                  placeholder="Record why you chose this decision. This reason is kept in the audit trail and used by the learning loop to improve future prioritisation."
                />
                {fieldErrors.reason && <span className="text-xs font-semibold text-rose-700">Reason required.</span>}
              </label>

              <button className="primary-button w-full justify-center" type="button" onClick={saveDecision} disabled={isSaving || isDetailLoading}>
                <Save size={18} aria-hidden="true" />
                Submit decision
              </button>
            </div>
          ) : (
            <div className="panel-body">
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white/62 p-4 text-sm leading-6 text-slate-600">
                {isDetailLoading ? "Loading review detail..." : "Select an exception from the list."}
              </div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

function ReviewChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-full border border-slate-200 bg-white/78 px-3 py-1 text-xs font-semibold text-slate-700">
      {label}: <span className="text-ink">{value}</span>
    </span>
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

function partyName(item: ReviewQueueItem) {
  return item.supplier_name ?? item.customer_name ?? "-";
}

function money(value: unknown) {
  return formatCurrency(Number(value ?? 0));
}

function textValue(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return String(value);
}
