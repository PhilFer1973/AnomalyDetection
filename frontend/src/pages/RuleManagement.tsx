import { Save, ToggleLeft, ToggleRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import type { AnomalyRule } from "../api/types";
import StatusMessage from "../components/StatusMessage";

export default function RuleManagement() {
  const [rules, setRules] = useState<AnomalyRule[]>([]);
  const [selectedRule, setSelectedRule] = useState<AnomalyRule | null>(null);
  const [parametersText, setParametersText] = useState("{}");
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const loadRules = useCallback(async () => {
    setIsBusy(true);
    try {
      const response = await apiClient.get<AnomalyRule[]>("/rules");
      setRules(response.data);
      setMessage(response.data.length ? "Rules loaded." : "No rules are configured yet.");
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

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Rules</p>
        <h2 className="mt-1 text-2xl font-semibold">Rule management-lite</h2>
      </div>

      {message && <StatusMessage>{message}</StatusMessage>}

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Configured rules</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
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
                  <td className="px-4 py-3">{rule.active ? "Yes" : "No"}</td>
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
          <div className="panel-header">
            <h3 className="text-base font-semibold">{selectedRule.rule_name}</h3>
          </div>
          <div className="panel-body grid gap-4 lg:grid-cols-2">
            <button
              className="secondary-button w-fit"
              type="button"
              onClick={() => setSelectedRule({ ...selectedRule, active: !selectedRule.active })}
            >
              {selectedRule.active ? <ToggleRight size={18} aria-hidden="true" /> : <ToggleLeft size={18} aria-hidden="true" />}
              {selectedRule.active ? "Active" : "Inactive"}
            </button>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Severity
              <select
                className="w-full rounded border border-slate-300 px-3 py-2"
                value={selectedRule.severity}
                onChange={(event) => setSelectedRule({ ...selectedRule, severity: event.target.value as AnomalyRule["severity"] })}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700 lg:col-span-2">
              Parameters JSON
              <textarea
                className="min-h-48 w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm"
                value={parametersText}
                onChange={(event) => setParametersText(event.target.value)}
              />
            </label>
            <button className="primary-button w-fit" type="button" onClick={saveRule} disabled={isBusy}>
              <Save size={18} aria-hidden="true" />
              Save rule
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
