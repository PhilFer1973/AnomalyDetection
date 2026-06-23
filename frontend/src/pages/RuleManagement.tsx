import { BrainCircuit, RefreshCw, Save, ToggleLeft, ToggleRight, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { AiRuleRecommendation, AiRuleReviewResponse, AnomalyRule } from "../api/types";
import StatusMessage from "../components/StatusMessage";

export default function RuleManagement() {
  const [rules, setRules] = useState<AnomalyRule[]>([]);
  const [selectedRule, setSelectedRule] = useState<AnomalyRule | null>(null);
  const [parametersText, setParametersText] = useState("{}");
  const [aiReview, setAiReview] = useState<AiRuleReviewResponse | null>(null);
  const [handledRecommendations, setHandledRecommendations] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const loadRules = useCallback(async (showMessage = false) => {
    setIsBusy(true);
    try {
      const response = await apiClient.get<AnomalyRule[]>("/rules");
      setRules(response.data);
      if (showMessage) {
        setMessage(response.data.length ? "Rules refreshed." : "No rules are configured yet.");
      }
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  function selectRule(rule: AnomalyRule) {
    setSelectedRule(rule);
    setParametersText(JSON.stringify(rule.parameters_json ?? {}, null, 2));
  }

  async function saveRule() {
    if (!selectedRule) {
      return;
    }
    setIsBusy(true);
    try {
      const parsedParameters = JSON.parse(parametersText) as Record<string, unknown>;
      await apiClient.patch(`/rules/${selectedRule.id}`, {
        active: selectedRule.active,
        severity: selectedRule.severity,
        parameters_json: parsedParameters
      });
      setMessage("Rule updated.");
      await loadRules();
    } catch (error) {
      setMessage(error instanceof SyntaxError ? "Parameters must be valid JSON." : errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function runAiRuleReview() {
    setIsBusy(true);
    try {
      const response = await apiClient.post<AiRuleReviewResponse>("/rules/ai-review");
      setAiReview(response.data);
      setHandledRecommendations(new Set());
      setIsAiModalOpen(true);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function applyRecommendation(recommendation: AiRuleRecommendation) {
    setIsBusy(true);
    try {
      if (recommendation.type === "Add" && recommendation.payload) {
        await apiClient.post("/rules/template", recommendation.payload);
      }
      if ((recommendation.type === "Amend" || recommendation.type === "Delete") && recommendation.rule_id && recommendation.payload) {
        await apiClient.patch(`/rules/${recommendation.rule_id}`, recommendation.payload);
      }
      setHandledRecommendations((current) => new Set(current).add(recommendation.id));
      setMessage(`${recommendation.type} recommendation applied.`);
      await loadRules();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  function ignoreRecommendation(recommendation: AiRuleRecommendation) {
    setHandledRecommendations((current) => new Set(current).add(recommendation.id));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Review, add or amend anomaly rules</h2>
        <div className="flex flex-wrap gap-2">
          <button className="primary-button" type="button" onClick={runAiRuleReview} disabled={isBusy}>
            <BrainCircuit size={18} aria-hidden="true" />
            AI rule review
          </button>
          <button className="secondary-button" type="button" onClick={() => loadRules(true)} disabled={isBusy}>
            <RefreshCw size={18} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {message && <StatusMessage tone={message.includes("applied") || message.includes("updated") ? "success" : "info"}>{message}</StatusMessage>}

      <section className="panel overflow-hidden">
        <div className="panel-header py-2">
          <h3 className="text-base font-semibold">Configured rules</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="text-left text-slate-600">
              <tr>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${rule.active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
                      {rule.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{rule.rule_name}</td>
                  <td className="px-4 py-3">{rule.rule_category}</td>
                  <td className="px-4 py-3">{rule.severity}</td>
                  <td className="px-4 py-3">
                    <button className="font-semibold text-ledger" type="button" onClick={() => selectRule(rule)}>
                      Select
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedRule && (
        <section className="panel">
          <div className="panel-header flex flex-wrap items-center justify-between gap-3 py-2">
            <h3 className="text-base font-semibold">{selectedRule.rule_name}</h3>
            <button className="secondary-button" type="button" onClick={() => setSelectedRule({ ...selectedRule, active: !selectedRule.active })}>
              {selectedRule.active ? <ToggleRight size={18} aria-hidden="true" /> : <ToggleLeft size={18} aria-hidden="true" />}
              {selectedRule.active ? "Active" : "Inactive"}
            </button>
          </div>
          <div className="panel-body grid gap-4 lg:grid-cols-[16rem_1fr_auto]">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Severity
              <select
                className="w-full rounded border px-3 py-2"
                value={selectedRule.severity}
                onChange={(event) => setSelectedRule({ ...selectedRule, severity: event.target.value as AnomalyRule["severity"] })}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Parameters JSON
              <textarea
                className="min-h-28 w-full rounded border px-3 py-2 font-mono text-sm"
                value={parametersText}
                onChange={(event) => setParametersText(event.target.value)}
              />
            </label>
            <button className="primary-button self-end" type="button" onClick={saveRule} disabled={isBusy}>
              <Save size={18} aria-hidden="true" />
              Save rule
            </button>
          </div>
        </section>
      )}

      {isAiModalOpen && aiReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/28 p-4 backdrop-blur-sm">
          <section className="panel max-h-[82vh] w-full max-w-3xl overflow-hidden">
            <div className="panel-header flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">AI rule review</h3>
                <p className="text-xs font-medium text-slate-500">{aiReview.message}</p>
              </div>
              <button className="secondary-button px-3" type="button" onClick={() => setIsAiModalOpen(false)} aria-label="Close AI rule review">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="panel-body max-h-[68vh] space-y-3 overflow-y-auto">
              {aiReview.recommendations.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white/72 p-4 text-sm text-slate-700">
                  {aiReview.message}
                </div>
              ) : (
                aiReview.recommendations.map((recommendation) => {
                  const handled = handledRecommendations.has(recommendation.id);
                  return (
                    <div key={recommendation.id} className="rounded-2xl border border-slate-200/80 bg-white/78 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${recommendationPill(recommendation.type)}`}>{recommendation.type}</span>
                          <h4 className="text-sm font-semibold text-ink">{recommendation.rule}</h4>
                          <p className="text-sm leading-6 text-slate-600">{recommendation.reason}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button className="primary-button px-3 py-2" type="button" onClick={() => applyRecommendation(recommendation)} disabled={isBusy || handled}>
                            {recommendation.type}
                          </button>
                          <button className="secondary-button px-3 py-2" type="button" onClick={() => ignoreRecommendation(recommendation)} disabled={handled}>
                            Ignore
                          </button>
                        </div>
                      </div>
                      {handled && <p className="mt-2 text-xs font-semibold text-slate-500">Handled</p>}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function recommendationPill(type: AiRuleRecommendation["type"]) {
  if (type === "Add") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (type === "Amend") {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }
  return "border-rose-200 bg-rose-50 text-rose-700";
}
