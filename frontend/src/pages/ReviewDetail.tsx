import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { apiClient, errorMessage } from "../api/client";
import type { ReviewDetailItem } from "../api/types";
import type { ReviewOutcome, ReviewAction } from "../types";
import StatusMessage from "../components/StatusMessage";
import { formatCurrency } from "../utils/format";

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

export default function ReviewDetail() {
  const { id } = useParams();
  const [item, setItem] = useState<ReviewDetailItem | null>(null);
  const [outcome, setOutcome] = useState<ReviewOutcome>("Genuine error - correction needed");
  const [action, setAction] = useState<ReviewAction>("Correction to be made");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let isMounted = true;
    apiClient
      .get<ReviewDetailItem>(`/review-queue/${id}`)
      .then((response) => {
        if (isMounted) {
          setItem(response.data);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setMessage(errorMessage(error));
        }
      });
    return () => {
      isMounted = false;
    };
  }, [id]);

  async function saveDecision() {
    if (!id) {
      return;
    }
    if (!reason.trim()) {
      setMessage("Reason is mandatory for every reviewed item.");
      return;
    }
    setIsBusy(true);
    try {
      await apiClient.post(`/review-queue/${id}/decision`, {
        outcome,
        action_taken: action,
        review_reason: reason,
        should_affect_learning: true,
        learning_weight: 1
      });
      setMessage("Review decision saved and learning signal considered.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Review detail</p>
        <h2 className="mt-1 text-2xl font-semibold">Outcome, action and reason are required</h2>
      </div>

      {message && <StatusMessage tone={message.includes("saved") ? "success" : "warning"}>{message}</StatusMessage>}

      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Posting and reason for flag</h3>
        </div>
        <div className="panel-body grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Detail label="Entity" value={String(item?.entity_code ?? "-")} />
          <Detail label="Period" value={String(item?.nominal_period ?? "-")} />
          <Detail label="GL account" value={String(item?.gl_account_code ?? "-")} />
          <Detail label="Amount" value={formatCurrency(Number(item?.signed_amount ?? 0))} />
          <div className="md:col-span-2 xl:col-span-4">
            <p className="text-sm font-medium text-slate-500">Why flagged</p>
            <p className="mt-1 text-sm text-slate-800">{String(item?.reason ?? "Load a review item to see detail.")}</p>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Decision</h3>
        </div>
        <form className="panel-body grid gap-4 lg:grid-cols-2">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Outcome
            <select className="w-full rounded border border-slate-300 px-3 py-2" value={outcome} onChange={(event) => setOutcome(event.target.value as ReviewOutcome)}>
              {outcomes.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Action
            <select className="w-full rounded border border-slate-300 px-3 py-2" value={action} onChange={(event) => setAction(event.target.value as ReviewAction)}>
              {actions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700 lg:col-span-2">
            Reason
            <textarea className="min-h-28 w-full rounded border border-slate-300 px-3 py-2" value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <button className="primary-button w-fit" type="button" onClick={saveDecision} disabled={isBusy}>
            <Save size={18} aria-hidden="true" />
            Save decision
          </button>
        </form>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}
