import { AlertTriangle, CheckCircle2, Flag, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { AnalyticalPosting, AnalyticalSummary } from "../api/types";
import StatusMessage from "../components/StatusMessage";
import { formatCurrency, formatPercent } from "../utils/format";

type ManualFlagCategory =
  | "Issue found manually"
  | "Accounting treatment query"
  | "Support required"
  | "Possible correction"
  | "Escalation required";

type ManualFlagAction =
  | "Needs review"
  | "Correction to be made"
  | "Awaiting support"
  | "Escalated"
  | "No action required";

const flagCategories: ManualFlagCategory[] = [
  "Issue found manually",
  "Accounting treatment query",
  "Support required",
  "Possible correction",
  "Escalation required"
];

const flagActions: ManualFlagAction[] = [
  "Needs review",
  "Correction to be made",
  "Awaiting support",
  "Escalated",
  "No action required"
];

export default function AnalyticalReview() {
  const [entity, setEntity] = useState("ENT01");
  const [period, setPeriod] = useState("06/2026");
  const [glAccount, setGlAccount] = useState("7000");
  const [summary, setSummary] = useState<AnalyticalSummary | null>(null);
  const [postings, setPostings] = useState<AnalyticalPosting[]>([]);
  const [selectedPosting, setSelectedPosting] = useState<AnalyticalPosting | null>(null);
  const [flagCategory, setFlagCategory] = useState<ManualFlagCategory>("Issue found manually");
  const [flagAction, setFlagAction] = useState<ManualFlagAction>("Needs review");
  const [flagReason, setFlagReason] = useState("");
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const engineFlagCount = useMemo(() => postings.filter((posting) => posting.has_open_engine_flag).length, [postings]);
  const debitTotal = useMemo(() => postings.reduce((total, posting) => total + Number(posting.debit_amount ?? 0), 0), [postings]);
  const creditTotal = useMemo(() => postings.reduce((total, posting) => total + Number(posting.credit_amount ?? 0), 0), [postings]);

  useEffect(() => {
    void loadReview();
  }, []);

  async function loadReview() {
    const requestedEntity = entity.trim().toUpperCase();
    const requestedPeriod = period.trim();
    const requestedGlAccount = glAccount.trim();

    if (!requestedEntity || !requestedPeriod || !requestedGlAccount) {
      setMessage("Entity, nominal period and GL account are required.");
      return;
    }

    setIsBusy(true);
    setEntity(requestedEntity);
    setPeriod(requestedPeriod);
    setGlAccount(requestedGlAccount);

    try {
      const [summaryResponse, postingsResponse] = await Promise.all([
        apiClient.get<AnalyticalSummary>("/analytical-review/summary", {
          params: { entity: requestedEntity, period: requestedPeriod, gl_account: requestedGlAccount }
        }),
        apiClient.get<AnalyticalPosting[]>("/analytical-review/postings", {
          params: { entity: requestedEntity, period: requestedPeriod, gl_account: requestedGlAccount }
        })
      ]);
      setSummary(summaryResponse.data);
      setPostings(postingsResponse.data);
      setSelectedPosting(postingsResponse.data[0] ?? null);
      setFlaggedIds(new Set());
      setFlagReason("");
      setMessage("");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function flagSelectedPosting() {
    if (!selectedPosting) {
      setMessage("Select a posting before raising a manual flag.");
      return;
    }
    if (!flagReason.trim()) {
      setMessage("Reason is mandatory for every manual flag.");
      return;
    }

    setIsBusy(true);
    try {
      await apiClient.post("/manual-flags", {
        gl_line_id: selectedPosting.id,
        flag_category: flagCategory,
        flag_reason: flagReason,
        action_taken: flagAction
      });
      setFlaggedIds((current) => new Set(current).add(selectedPosting.id));
      setFlagReason("");
      setMessage("Manual flag recorded and learning signal created.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  const messageTone = message.includes("recorded") ? "success" : message.includes("required") || message.includes("Network") ? "warning" : "info";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Analytical review</p>
          <h2 className="mt-1 text-2xl font-semibold">Accounting review by entity, period and account</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Review period movements, inspect posting detail and raise manual flags from the ledger lines.</p>
        </div>
        <button className="secondary-button" type="button" onClick={loadReview} disabled={isBusy}>
          <RefreshCw size={18} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="panel-body grid items-end gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Entity
            <input className="w-full rounded border px-3 py-2" value={entity} onChange={(event) => setEntity(event.target.value)} placeholder="ENT01" />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Nominal period
            <input className="w-full rounded border px-3 py-2" value={period} onChange={(event) => setPeriod(event.target.value)} placeholder="06/2026" />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            GL account
            <input className="w-full rounded border px-3 py-2" value={glAccount} onChange={(event) => setGlAccount(event.target.value)} placeholder="7000" />
          </label>
          <button className="primary-button h-11 justify-center" type="button" onClick={loadReview} disabled={isBusy}>
            <Search size={18} aria-hidden="true" />
            Load
          </button>
        </div>
      </section>

      {message && <StatusMessage tone={messageTone}>{message}</StatusMessage>}

      <section className="panel">
        <div className="panel-body grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr]">
          <PeriodTotal label="Current period" period={summary?.nominal_period ?? period} value={summary?.current_period_total} />
          <PeriodTotal label="Prior period" period={summary?.prior_period ?? "-"} value={summary?.prior_period_total} />
          <PeriodTotal label="Same period last year" period={summary?.same_period_last_year ?? "-"} value={summary?.same_period_last_year_total} />
          <div className="grid gap-2 rounded-2xl border border-slate-200/80 bg-white/68 p-3">
            <Movement label="Vs prior" amount={summary?.movement_vs_prior} percent={summary?.movement_vs_prior_pct} />
            <Movement label="Vs last year" amount={summary?.movement_vs_last_year} percent={summary?.movement_vs_last_year_pct} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(24rem,0.75fr)]">
        <div className="panel overflow-hidden">
          <div className="panel-header flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">Posting detail</h3>
              <p className="text-xs font-medium text-slate-500">
                {postings.length.toLocaleString()} rows · Debits {formatCurrency(debitTotal)} · Credits {formatCurrency(creditTotal)} · {engineFlagCount.toLocaleString()} engine flagged
              </p>
            </div>
            <span className="rounded-full border border-blue-100 bg-blue-50/90 px-3 py-1 text-xs font-semibold text-blue-700">
              {summary?.entity_code ?? entity} · {summary?.gl_account_code ?? glAccount}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="w-24 px-4 py-3">Status</th>
                  <th className="px-4 py-3">Journal</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Party</th>
                  <th className="px-4 py-3">Cost centre</th>
                  <th className="px-4 py-3">Tax / invoice</th>
                  <th className="px-4 py-3 text-right">Signed amount</th>
                  <th className="px-4 py-3">Narrative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {postings.length === 0 ? (
                  <tr>
                    <td className="px-4 py-4 text-slate-600" colSpan={8}>
                      No postings found for this entity, period and GL account.
                    </td>
                  </tr>
                ) : (
                  postings.map((posting) => {
                    const isSelected = posting.id === selectedPosting?.id;
                    const wasFlagged = flaggedIds.has(posting.id);
                    return (
                      <tr
                        key={posting.id}
                        className={`cursor-pointer ${isSelected ? "bg-blue-50/90 shadow-[inset_4px_0_0_rgba(59,108,255,0.78)]" : ""}`}
                        tabIndex={0}
                        onClick={() => setSelectedPosting(posting)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedPosting(posting);
                          }
                        }}
                      >
                        <td className="px-4 py-3">
                          <PostingStatus hasEngineFlag={posting.has_open_engine_flag} wasFlagged={wasFlagged} />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{posting.journal_number}</p>
                          <p className="text-xs text-slate-500">Line {String(posting.journal_line_number ?? "-")}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{posting.journal_date}</td>
                        <td className="px-4 py-3">{posting.supplier_name ?? posting.customer_name ?? "-"}</td>
                        <td className="px-4 py-3">
                          <p>{posting.cost_centre ?? "-"}</p>
                          <p className="text-xs text-slate-500">{posting.project_code ?? "No project"}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{posting.tax_code ?? "-"}</p>
                          <p className="text-xs text-slate-500">{posting.invoice_number ?? "No invoice"}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(Number(posting.signed_amount))}</td>
                        <td className="max-w-sm px-4 py-3 text-slate-600">{posting.narrative}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="panel xl:sticky xl:top-4 xl:self-start">
          <div className="panel-header flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">Posting action</h3>
              <p className="text-xs font-medium text-slate-500">Select a line, then record the reason for any manual flag.</p>
            </div>
            <Flag className="text-ledger" size={20} aria-hidden="true" />
          </div>

          {selectedPosting ? (
            <div className="panel-body space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <PostingStatus hasEngineFlag={selectedPosting.has_open_engine_flag} wasFlagged={flaggedIds.has(selectedPosting.id)} />
                <span className="rounded-full border border-slate-200 bg-white/78 px-3 py-1 text-xs font-semibold text-slate-700">{selectedPosting.source_system}</span>
                <span className="rounded-full border border-violet-100 bg-violet-50/90 px-3 py-1 text-xs font-semibold text-violet-700">{selectedPosting.posting_type ?? "Posting"}</span>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/72 p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <InlineFact label="Journal" value={`${selectedPosting.journal_number} / line ${String(selectedPosting.journal_line_number ?? "-")}`} />
                  <InlineFact label="Date" value={selectedPosting.journal_date} />
                  <InlineFact label="Party" value={selectedPosting.supplier_name ?? selectedPosting.customer_name ?? "-"} />
                  <InlineFact label="Amount" value={formatCurrency(Number(selectedPosting.signed_amount))} />
                </div>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Narrative</p>
                <p className="mt-1 max-h-12 overflow-y-auto text-sm leading-6 text-slate-800">{selectedPosting.narrative}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm font-semibold text-slate-700">
                  Flag category
                  <select className="w-full rounded-2xl border px-3 py-2 text-sm" value={flagCategory} onChange={(event) => setFlagCategory(event.target.value as ManualFlagCategory)}>
                    {flagCategories.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-sm font-semibold text-slate-700">
                  Action
                  <select className="w-full rounded-2xl border px-3 py-2 text-sm" value={flagAction} onChange={(event) => setFlagAction(event.target.value as ManualFlagAction)}>
                    {flagActions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-2 text-sm font-semibold text-slate-700">
                Reason
                <textarea
                  className="min-h-20 w-full rounded-2xl border px-3 py-2 text-sm leading-6"
                  value={flagReason}
                  onChange={(event) => setFlagReason(event.target.value)}
                  placeholder="Record why this posting needs review, correction, support or escalation."
                />
              </label>

              <button className="primary-button w-full justify-center" type="button" onClick={flagSelectedPosting} disabled={isBusy || flaggedIds.has(selectedPosting.id)}>
                <Flag size={18} aria-hidden="true" />
                {flaggedIds.has(selectedPosting.id) ? "Manual flag recorded" : "Submit manual flag"}
              </button>

              <div className="grid gap-2 border-t border-slate-200/80 pt-3 sm:grid-cols-2">
                <Detail label="Tax / invoice" value={`${selectedPosting.tax_code ?? "-"} / ${selectedPosting.invoice_number ?? "-"}`} />
                <Detail label="Debit / credit" value={`${formatCurrency(Number(selectedPosting.debit_amount))} / ${formatCurrency(Number(selectedPosting.credit_amount))}`} />
                <Detail label="User / attachment" value={`${selectedPosting.user_id} / ${selectedPosting.attachment_indicator ?? "-"}`} />
                <Detail label="Cost centre" value={selectedPosting.cost_centre ?? "-"} />
              </div>
            </div>
          ) : (
            <div className="panel-body">
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white/62 p-5 text-sm leading-6 text-slate-600">No posting selected.</div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

function PeriodTotal({ label, period, value }: { label: string; period: string; value: number | string | undefined }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/68 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-500">{period}</p>
      <p className="mt-1 text-xl font-semibold text-ink">{formatCurrency(Number(value ?? 0))}</p>
    </div>
  );
}

function Movement({ label, amount, percent }: { label: string; amount: number | string | undefined; percent: number | string | null | undefined }) {
  const numericAmount = Number(amount ?? 0);
  const positive = numericAmount >= 0;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-slate-600">{label}</span>
      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${positive ? "border-blue-100 bg-blue-50 text-blue-700" : "border-violet-100 bg-violet-50 text-violet-700"}`}>
        {formatCurrency(numericAmount)} · {formatPercent(percent == null ? null : Number(percent))}
      </span>
    </div>
  );
}

function PostingStatus({ hasEngineFlag, wasFlagged }: { hasEngineFlag: boolean; wasFlagged: boolean }) {
  if (wasFlagged) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 size={13} aria-hidden="true" />
        Flagged
      </span>
    );
  }
  if (hasEngineFlag) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        <AlertTriangle size={13} aria-hidden="true" />
        Engine
      </span>
    );
  }
  return <span className="inline-flex rounded-full border border-slate-200 bg-white/78 px-2.5 py-1 text-xs font-semibold text-slate-600">Clear</span>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/66 p-2.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function InlineFact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}
