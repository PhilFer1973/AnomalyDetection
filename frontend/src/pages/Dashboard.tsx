import { useEffect, useState } from "react";
import { AlertCircle, Archive, CheckCircle2, Radar } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { apiClient, errorMessage } from "../api/client";
import type { DashboardSummary, DashboardTrends } from "../api/types";
import MetricTile from "../components/MetricTile";
import StatusMessage from "../components/StatusMessage";

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<DashboardTrends | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    Promise.all([apiClient.get<DashboardSummary>("/dashboard/summary"), apiClient.get<DashboardTrends>("/dashboard/trends")])
      .then(([summaryResponse, trendResponse]) => {
        if (!isMounted) {
          return;
        }
        setSummary(summaryResponse.data);
        setTrends(trendResponse.data);
      })
      .catch((error) => {
        if (isMounted) {
          setMessage(errorMessage(error));
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const chartRows = (trends?.open_exceptions_by_month ?? []).map((row) => ({
    month: row.nominal_period,
    open: row.open_exceptions,
    confirmed:
      trends?.confirmed_issues_by_month.find((confirmed) => confirmed.nominal_period === row.nominal_period)?.confirmed_issues ?? 0
  }));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">FD/CFO summary</p>
        <h2 className="mt-1 text-2xl font-semibold text-ink">Finance review dashboard</h2>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Link className="block" to="/review" aria-label="Open review queue">
          <MetricTile
            label="Open exceptions"
            value={summary?.open_exceptions ?? 0}
            tone="caution"
            icon={<AlertCircle size={18} aria-hidden="true" />}
            detail="Review queue priority"
          />
        </Link>
        <MetricTile
          label="Confirmed issues"
          value={summary?.confirmed_issues ?? 0}
          tone="control"
          icon={<CheckCircle2 size={18} aria-hidden="true" />}
          detail="Finance decisions logged"
        />
        <MetricTile
          label="Items found manually"
          value={summary?.items_found_manually ?? 0}
          tone="neutral"
          icon={<Radar size={18} aria-hidden="true" />}
          detail="Coverage from analytical review"
        />
        <MetricTile
          label="Accepted as immaterial - logged"
          value={summary?.accepted_as_immaterial_logged ?? 0}
          tone="good"
          icon={<Archive size={18} aria-hidden="true" />}
          detail="Audit trail retained"
        />
      </section>

      {message && <StatusMessage tone="warning">{message}</StatusMessage>}

      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Open exceptions and confirmed issues by month</h3>
        </div>
        <div className="h-80 p-4">
          {chartRows.length === 0 ? (
            <div className="dashboard-signal-preview">
              <div className="signal-line" aria-hidden="true" />
              <div className="signal-copy">
                <p className="text-sm font-semibold text-ink">Signal trends are ready for review data</p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  GL uploads, anomaly reviews and decisions will populate this control trend.
                </p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows}>
                <defs>
                  <linearGradient id="openGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#A35CFF" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#5B6CFF" stopOpacity={0.72} />
                  </linearGradient>
                  <linearGradient id="confirmedGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#3FD3E8" stopOpacity={0.96} />
                    <stop offset="100%" stopColor="#3B6CFF" stopOpacity={0.72} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="open"
                  name="Open exceptions"
                  fill="url(#openGradient)"
                  maxBarSize={18}
                  minPointSize={2}
                  radius={[8, 8, 0, 0]}
                  stroke="#6f63ff"
                  strokeOpacity={0.18}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="confirmed"
                  name="Confirmed issues"
                  fill="url(#confirmedGradient)"
                  maxBarSize={18}
                  minPointSize={2}
                  radius={[8, 8, 0, 0]}
                  stroke="#3fd3e8"
                  strokeOpacity={0.2}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <TrendList title="Rule firing trend" rows={trends?.rule_firing_trend ?? []} labelKey="rule_name" />
        <TrendList title="Detection quality trend" rows={trends?.detection_quality_trend ?? []} labelKey="outcome" />
      </section>
    </div>
  );
}

function TrendList({
  title,
  rows,
  labelKey
}: {
  title: string;
  rows: Array<Record<string, string | number>>;
  labelKey: string;
}) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <div className="panel-body space-y-2">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-600">No trend data yet.</p>
        ) : (
          rows.slice(0, 8).map((row) => (
            <div key={String(row[labelKey])} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-slate-700">{row[labelKey]}</span>
              <span className="font-semibold text-ink">{row.item_count}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
