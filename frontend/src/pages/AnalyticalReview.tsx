import { Flag, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { AnalyticalAccount, AnalyticalPosting, AnalyticalSummary, LatestContext } from "../api/types";
import StatusMessage from "../components/StatusMessage";
import type { ReviewAction, ReviewOutcome } from "../types";
import { formatCurrency, formatPercent } from "../utils/format";

type PeriodKey = "current" | "prior" | "lastYear";

type PeriodPostings = Record<PeriodKey, AnalyticalPosting[]>;

type SelectedPosting = {
  posting: AnalyticalPosting;
  periodKey: PeriodKey;
  periodLabel: string;
  period: string;
};

type DecisionOption = {
  id: string;
  label: string;
  outcome: ReviewOutcome;
  action: ReviewAction;
};

const emptyPostings: PeriodPostings = {
  current: [],
  prior: [],
  lastYear: []
};

const decisionOptions: DecisionOption[] = [
  {
    id: "manual_no_issue",
    label: "No issue - leave as posted",
    outcome: "Correct posting - no issue",
    action: "No action required"
  },
  {
    id: "manual_correction_needed",
    label: "Error - correction needed",
    outcome: "Genuine error - correction needed",
    action: "Correction to be made"
  },
  {
    id: "manual_tax_policy_issue",
    label: "Tax or policy issue - correction needed",
    outcome: "Policy or tax issue",
    action: "Correction to be made"
  },
  {
    id: "manual_awaiting_support",
    label: "Awaiting support or explanation",
    outcome: "Insufficient support or explanation",
    action: "Awaiting support"
  },
  {
    id: "manual_escalate",
    label: "Escalate for finance review",
    outcome: "Needs further review",
    action: "Escalated"
  },
  {
    id: "manual_unusual_acceptable",
    label: "Unusual but acceptable - log reason",
    outcome: "Unusual but acceptable",
    action: "No action required"
  },
  {
    id: "manual_corrected",
    label: "Correction already made",
    outcome: "Genuine error - correction needed",
    action: "Corrected"
  },
  {
    id: "manual_rule_update",
    label: "Rule added or amended",
    outcome: "Correct posting - no issue",
    action: "Rule added or amended"
  }
];

export default function AnalyticalReview() {
  const [entity, setEntity] = useState("ENT01");
  const [period, setPeriod] = useState("");
  const [glAccount, setGlAccount] = useState("7000");
  const [accounts, setAccounts] = useState<AnalyticalAccount[]>([]);
  const [summary, setSummary] = useState<AnalyticalSummary | null>(null);
  const [postingsByPeriod, setPostingsByPeriod] = useState<PeriodPostings>(emptyPostings);
  const [selectedPosting, setSelectedPosting] = useState<SelectedPosting | null>(null);
  const [flagDecisionId, setFlagDecisionId] = useState("");
  const [flagReason, setFlagReason] = useState("");
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [decisionError, setDecisionError] = useState(false);
  const [reasonError, setReasonError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const periodCards = useMemo(
    () => [
      {
        key: "current" as const,
        label: "Current period",
        period: summary?.nominal_period ?? period,
        value: summary?.current_period_total,
        movement: null,
        movementPct: null,
        movementLabel: null
      },
      {
        key: "prior" as const,
        label: "Prior month",
        period: summary?.prior_period ?? "-",
        value: summary?.prior_period_total,
        movement: summary?.movement_vs_prior,
        movementPct: summary?.movement_vs_prior_pct,
        movementLabel: "Current vs prior"
      },
      {
        key: "lastYear" as const,
        label: "Same period last year",
        period: summary?.same_period_last_year ?? "-",
        value: summary?.same_period_last_year_total,
        movement: summary?.movement_vs_last_year,
        movementPct: summary?.movement_vs_last_year_pct,
        movementLabel: "Current vs last year"
      }
    ],
    [period, summary]
  );

  useEffect(() => {
    async function initialiseReview() {
      try {
        const response = await apiClient.get<LatestContext>("/dashboard/latest-context");
        const nextEntity = response.data.latest_entity_code ?? "ENT01";
        const nextPeriod = response.data.latest_nominal_period ?? "";
        setEntity(nextEntity);
        setPeriod(nextPeriod);
        await loadAccounts(nextEntity);
        if (nextPeriod) {
          await loadReview(nextEntity, nextPeriod, glAccount);
        } else {
          setMessage("Upload a GL extract before running analytical review.");
        }
      } catch (error) {
        setMessage(errorMessage(error));
      }
    }

    void initialiseReview();
  }, []);

  async function loadAccounts(entityFilter: string) {
    try {
      const response = await apiClient.get<AnalyticalAccount[]>("/analytical-review/accounts", {
        params: { entity: entityFilter.trim().toUpperCase() || undefined }
      });
      setAccounts(response.data);
      if (!response.data.some((account) => account.gl_account_code === glAccount) && response.data[0]) {
        setGlAccount(response.data[0].gl_account_code);
      }
      return response.data;
    } catch (error) {
      setMessage(errorMessage(error));
      return [];
    }
  }

  async function loadReview(entityOverride = entity, periodOverride = period, glAccountOverride = glAccount) {
    const requestedEntity = entityOverride.trim().toUpperCase();
    const requestedPeriod = periodOverride.trim();
    const requestedGlAccount = glAccountOverride.trim();

    if (!requestedEntity || !requestedPeriod || !requestedGlAccount) {
      setMessage("Entity, nominal period and GL account are required.");
      return;
    }

    setIsBusy(true);
    setEntity(requestedEntity);
    setPeriod(requestedPeriod);
    setGlAccount(requestedGlAccount);

    try {
      await loadAccounts(requestedEntity);
      const summaryResponse = await apiClient.get<AnalyticalSummary>("/analytical-review/summary", {
        params: { entity: requestedEntity, period: requestedPeriod, gl_account: requestedGlAccount }
      });
      const nextSummary = summaryResponse.data;
      const [currentResponse, priorResponse, lastYearResponse] = await Promise.all([
        apiClient.get<AnalyticalPosting[]>("/analytical-review/postings", {
          params: { entity: requestedEntity, period: nextSummary.nominal_period, gl_account: requestedGlAccount }
        }),
        apiClient.get<AnalyticalPosting[]>("/analytical-review/postings", {
          params: { entity: requestedEntity, period: nextSummary.prior_period, gl_account: requestedGlAccount }
        }),
        apiClient.get<AnalyticalPosting[]>("/analytical-review/postings", {
          params: { entity: requestedEntity, period: nextSummary.same_period_last_year, gl_account: requestedGlAccount }
        })
      ]);

      const nextPostings: PeriodPostings = {
        current: currentResponse.data,
        prior: priorResponse.data,
        lastYear: lastYearResponse.data
      };

      setSummary(nextSummary);
      setPostingsByPeriod(nextPostings);
      setSelectedPosting(firstAvailablePosting(nextPostings, nextSummary));
      setFlaggedIds(new Set());
      setFlagDecisionId("");
      setFlagReason("");
      setDecisionError(false);
      setReasonError(false);
      setMessage("");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  function selectPosting(nextPosting: SelectedPosting) {
    setSelectedPosting(nextPosting);
    setDecisionError(false);
    setReasonError(false);
    setMessage("");
  }

  async function flagSelectedPosting() {
    if (!selectedPosting) {
      setMessage("Select a current-period posting before raising a manual flag.");
      return;
    }
    if (selectedPosting.periodKey !== "current") {
      setMessage("Only current-period postings can be flagged from analytical review.");
      return;
    }
    if (!flagDecisionId) {
      setDecisionError(true);
      setMessage("Decision is mandatory for every manual flag.");
      return;
    }
    if (!flagReason.trim()) {
      setReasonError(true);
      setMessage("Reason is mandatory for every manual flag.");
      return;
    }

    const selectedDecision = decisionOptions.find((option) => option.id === flagDecisionId);
    if (!selectedDecision) {
      setDecisionError(true);
      setMessage("Select a valid decision before submitting.");
      return;
    }

    setIsBusy(true);
    try {
      await apiClient.post("/manual-flags", {
        gl_line_id: selectedPosting.posting.id,
        flag_category: selectedDecision.outcome,
        flag_reason: flagReason,
        action_taken: selectedDecision.action
      });
      setFlaggedIds((current) => new Set(current).add(selectedPosting.posting.id));
      setFlagDecisionId("");
      setFlagReason("");
      setDecisionError(false);
      setReasonError(false);
      setMessage("Manual flag recorded and learning signal created.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  const canFlag = selectedPosting?.periodKey === "current";
  const selectedAlreadyFlagged = selectedPosting ? flaggedIds.has(selectedPosting.posting.id) : false;
  const messageTone = message.includes("recorded") ? "success" : message.includes("required") || message.includes("Only") || message.includes("mandatory") || message.includes("Select") ? "warning" : "info";

  return (
    <div className="flex h-[calc(100vh-3.25rem)] min-h-0 flex-col gap-2 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Analytical review - review postings to identify other anomalies</h2>
        <button className="secondary-button" type="button" onClick={() => loadReview()} disabled={isBusy}>
          <RefreshCw size={18} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="panel-body grid items-end gap-2 py-1.5 md:grid-cols-[0.62fr_0.62fr_1.45fr_auto]">
          <label className="space-y-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Entity
            <input className="h-8 w-full rounded border px-2.5 text-xs" value={entity} onChange={(event) => setEntity(event.target.value)} placeholder="ENT01" />
          </label>
          <label className="space-y-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Nominal period
            <input className="h-8 w-full rounded border px-2.5 text-xs" value={period} onChange={(event) => setPeriod(event.target.value)} placeholder="06/2026" />
          </label>
          <label className="space-y-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            GL account
            <select className="h-8 w-full rounded border px-2.5 text-xs" value={glAccount} onChange={(event) => setGlAccount(event.target.value)}>
              {accounts.length === 0 ? (
                <option value={glAccount}>{glAccount}</option>
              ) : (
                accounts.map((account) => (
                  <option key={account.gl_account_code} value={account.gl_account_code}>
                    {account.gl_account_code} - {account.gl_account_name}
                  </option>
                ))
              )}
            </select>
          </label>
          <button className="primary-button h-8 justify-center px-3 py-1.5 text-xs" type="button" onClick={() => loadReview()} disabled={isBusy}>
            <Search size={17} aria-hidden="true" />
            Load
          </button>
        </div>
      </section>

      {message && <StatusMessage tone={messageTone}>{message}</StatusMessage>}

      <section className="grid gap-2 lg:grid-cols-3">
        {periodCards.map((card) => (
          <PeriodCard
            key={card.key}
            label={card.label}
            period={card.period}
            total={card.value}
            movement={card.movement}
            movementPct={card.movementPct}
            movementLabel={card.movementLabel}
          />
        ))}
      </section>

      <section className="grid min-h-0 flex-1 gap-3 xl:grid-cols-3">
        <PostingBox
          title="Current period"
          period={summary?.nominal_period ?? period}
          postings={postingsByPeriod.current}
          selected={selectedPosting}
          periodKey="current"
          onSelect={(posting) =>
            selectPosting({
              posting,
              periodKey: "current",
              periodLabel: "Current period",
              period: summary?.nominal_period ?? period
            })
          }
        />
        <PostingBox
          title="Prior month"
          period={summary?.prior_period ?? "-"}
          postings={postingsByPeriod.prior}
          selected={selectedPosting}
          periodKey="prior"
          onSelect={(posting) =>
            selectPosting({
              posting,
              periodKey: "prior",
              periodLabel: "Prior month",
              period: summary?.prior_period ?? "-"
            })
          }
        />
        <PostingBox
          title="Same period last year"
          period={summary?.same_period_last_year ?? "-"}
          postings={postingsByPeriod.lastYear}
          selected={selectedPosting}
          periodKey="lastYear"
          onSelect={(posting) =>
            selectPosting({
              posting,
              periodKey: "lastYear",
              periodLabel: "Same period last year",
              period: summary?.same_period_last_year ?? "-"
            })
          }
        />
      </section>

      <section className="panel">
        <div className="panel-header flex flex-wrap items-center justify-between gap-3 py-1">
          <h3 className="text-sm font-semibold">Selected posting detail</h3>
          <span className="rounded-full border border-blue-100 bg-blue-50/90 px-3 py-1 text-xs font-semibold text-blue-700">
            {selectedPosting ? `${selectedPosting.periodLabel} - ${selectedPosting.period}` : "No posting selected"}
          </span>
        </div>
        <div className="panel-body py-1.5">
          {selectedPosting ? (
            <div className="space-y-1 text-[10px] leading-4">
              <div className="grid gap-x-4 gap-y-1 md:grid-cols-3 xl:grid-cols-[1.35fr_0.75fr_1.2fr_1.35fr_1fr_2fr]">
                <Detail label="Journal" value={`${selectedPosting.posting.journal_number} / line ${String(selectedPosting.posting.journal_line_number ?? "-")}`} />
                <Detail label="Date" value={selectedPosting.posting.journal_date} />
                <Detail label="Source / user" value={`${selectedPosting.posting.source_system} / ${selectedPosting.posting.user_id}`} />
                <Detail label="Supplier/customer" value={selectedPosting.posting.supplier_name ?? selectedPosting.posting.customer_name ?? "-"} />
                <Detail label="Invoice" value={selectedPosting.posting.invoice_number ?? "-"} />
                <Detail label="Narrative" value={selectedPosting.posting.narrative} />
              </div>
              <div className="grid gap-x-4 gap-y-1 md:grid-cols-4 xl:grid-cols-[1.25fr_0.85fr_0.85fr_0.75fr_0.75fr_1fr_1.25fr]">
                <Detail label="Posting type" value={selectedPosting.posting.posting_type ?? "-"} />
                <Detail label="Tax code" value={selectedPosting.posting.tax_code ?? "-"} />
                <Detail label="Attachment" value={selectedPosting.posting.attachment_indicator ?? "-"} />
                <Detail label="Debit" value={money(selectedPosting.posting.debit_amount)} />
                <Detail label="Credit" value={money(selectedPosting.posting.credit_amount)} />
                <Detail label="Signed amount" value={money(selectedPosting.posting.signed_amount)} />
                <Detail label="VAT / gross" value={`${money(selectedPosting.posting.vat_amount)} / ${money(selectedPosting.posting.gross_amount)}`} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-600">Select a posting from one of the three period boxes.</p>
          )}
        </div>
      </section>

      <section className={`panel ${!canFlag ? "opacity-75" : ""}`}>
        <div className="panel-body grid items-end gap-2 py-1.5 lg:grid-cols-[1.05fr_minmax(20rem,2fr)_auto]">
          <label className="space-y-0.5 text-xs font-semibold text-slate-700">
            Decision
            <select
              className={`h-9 w-full rounded-2xl border px-3 text-xs ${decisionError ? "border-red-400 bg-red-50/80" : ""}`}
              value={flagDecisionId}
              onChange={(event) => {
                setFlagDecisionId(event.target.value);
                setDecisionError(false);
              }}
              disabled={!canFlag}
            >
              <option value="">Select decision</option>
              {decisionOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-0.5 text-xs font-semibold text-slate-700">
            Reason
            <input
              className={`h-9 w-full rounded-2xl border px-3 text-xs ${reasonError ? "border-red-400 bg-red-50/80" : ""}`}
              value={flagReason}
              onChange={(event) => {
                setFlagReason(event.target.value);
                setReasonError(false);
              }}
              placeholder={canFlag ? "Record the reason. This is retained and used by the learning loop." : "Prior-period postings are view only."}
              disabled={!canFlag}
            />
          </label>
          <button className="primary-button h-9 justify-center px-4 py-2 text-xs" type="button" onClick={flagSelectedPosting} disabled={!canFlag || isBusy || !selectedPosting || selectedAlreadyFlagged}>
            <Flag size={17} aria-hidden="true" />
            Submit
          </button>
        </div>
      </section>
    </div>
  );
}

function PostingBox({
  title,
  period,
  postings,
  selected,
  periodKey,
  onSelect
}: {
  title: string;
  period: string;
  postings: AnalyticalPosting[];
  selected: SelectedPosting | null;
  periodKey: PeriodKey;
  onSelect: (posting: AnalyticalPosting) => void;
}) {
  return (
    <section className="panel flex min-h-0 flex-col overflow-hidden">
      <div className="panel-header flex items-center justify-between gap-3 py-1.5">
        <h3 className="text-xs font-semibold uppercase text-slate-700">{title} - {period}</h3>
        <span className="rounded-full border border-slate-200 bg-white/78 px-2.5 py-1 text-xs font-semibold text-slate-600">{postings.length.toLocaleString()} rows</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {postings.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate-600">No postings for this period.</p>
        ) : (
          postings.map((posting) => {
            const isSelected = selected?.posting.id === posting.id && selected.periodKey === periodKey;
            return (
              <button
                key={posting.id}
                className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-slate-100 px-4 py-1.5 text-left text-xs hover:bg-blue-50/80 ${
                  isSelected ? "bg-blue-50/90 shadow-[inset_4px_0_0_rgba(59,108,255,0.78)]" : ""
                }`}
                type="button"
                onClick={() => onSelect(posting)}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{posting.narrative}</span>
                </span>
                <span className="whitespace-nowrap font-semibold text-slate-800">{money(posting.signed_amount)}</span>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}

function PeriodCard({
  label,
  period,
  total,
  movement,
  movementPct,
  movementLabel
}: {
  label: string;
  period: string;
  total: number | string | undefined;
  movement: number | string | null | undefined;
  movementPct: number | string | null | undefined;
  movementLabel: string | null;
}) {
  return (
    <section className="panel">
      <div className="panel-body py-1.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-500">{label} - {period}</p>
          </div>
          {movementLabel && <p className="text-right text-[10px] font-semibold uppercase text-slate-500">{movementLabel}</p>}
        </div>
        <div className="mt-1 flex items-end justify-between gap-3">
          <p className="text-lg font-semibold text-ink">{money(total)}</p>
          {movement !== null && movement !== undefined && (
            <p className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-right text-[10px] font-semibold text-blue-700">
              {money(movement)} / {formatPercent(movementPct == null ? null : Number(movementPct))}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <span className="min-w-0 truncate font-semibold text-ink" title={`${label}: ${value}`}>
      <span className="uppercase text-slate-500">{label}: </span>
      {value}
    </span>
  );
}

function firstAvailablePosting(postings: PeriodPostings, summary: AnalyticalSummary): SelectedPosting | null {
  if (postings.current[0]) {
    return {
      posting: postings.current[0],
      periodKey: "current",
      periodLabel: "Current period",
      period: summary.nominal_period
    };
  }
  if (postings.prior[0]) {
    return {
      posting: postings.prior[0],
      periodKey: "prior",
      periodLabel: "Prior month",
      period: summary.prior_period
    };
  }
  if (postings.lastYear[0]) {
    return {
      posting: postings.lastYear[0],
      periodKey: "lastYear",
      periodLabel: "Same period last year",
      period: summary.same_period_last_year
    };
  }
  return null;
}

function money(value: unknown) {
  return formatCurrency(Number(value ?? 0));
}
