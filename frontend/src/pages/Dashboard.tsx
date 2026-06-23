import { AlertCircle, Archive, CheckCircle2, Radar, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { apiClient, errorMessage } from "../api/client";
import type { DashboardSummary, DashboardTrends } from "../api/types";
import StatusMessage from "../components/StatusMessage";

const chartColors = ["#3b6cff", "#37cde7", "#7b5cff", "#f472b6", "#22c55e", "#f59e0b"];

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<DashboardTrends | null>(null);
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsBusy(true);
    try {
      const [summaryResponse, trendResponse] = await Promise.all([
        apiClient.get<DashboardSummary>("/dashboard/summary"),
        apiClient.get<DashboardTrends>("/dashboard/trends")
      ]);
      setSummary(summaryResponse.data);
      setTrends(trendResponse.data);
      setMessage("");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summaryMetrics = useMemo(
    () => [
      {
        label: "Open exceptions",
        value: summary?.open_exceptions ?? 0,
        detail: "Review queue",
        tone: "rose" as const,
        icon: <AlertCircle size={17} aria-hidden="true" />
      },
      {
        label: "Confirmed issues",
        value: summary?.confirmed_issues ?? 0,
        detail: "Finance decisions",
        tone: "blue" as const,
        icon: <CheckCircle2 size={17} aria-hidden="true" />
      },
      {
        label: "Manual flags",
        value: summary?.items_found_manually ?? 0,
        detail: "Analytical review",
        tone: "violet" as const,
        icon: <Radar size={17} aria-hidden="true" />
      },
      {
        label: "Immaterial logged",
        value: summary?.accepted_as_immaterial_logged ?? 0,
        detail: "Audit trail retained",
        tone: "emerald" as const,
        icon: <Archive size={17} aria-hidden="true" />
      }
    ],
    [summary]
  );

  const summaryTotal = Math.max(
    summaryMetrics.reduce((total, metric) => total + metric.value, 0),
    1
  );

  const monthRows = trends?.open_exceptions_by_month ?? [];
  const ruleRows = trends?.rule_firing_trend ?? [];
  const qualityRows = trends?.detection_quality_trend ?? [];

  return (
    <div className="space-y-3 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Finance control dashboard</h2>
          {summary?.latest_nominal_period && (
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Current review period: {summary.latest_nominal_period}</p>
          )}
        </div>
        <button className="secondary-button" type="button" onClick={loadDashboard} disabled={isBusy}>
          <RefreshCw size={18} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {message && <StatusMessage tone="warning">{message}</StatusMessage>}

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Link className="block" to="/review" aria-label="Open review queue">
          <MetricChartTile {...summaryMetrics[0]} share={summaryMetrics[0].value / summaryTotal} />
        </Link>
        {summaryMetrics.slice(1).map((metric) => (
          <MetricChartTile key={metric.label} {...metric} share={metric.value / summaryTotal} />
        ))}
      </section>

      <section className="grid gap-3 xl:grid-cols-[1.15fr_1fr_0.9fr]">
        <ChartPanel title="Open exceptions by month">
          <MonthlyBars rows={monthRows.slice(-8)} />
        </ChartPanel>
        <ChartPanel title="Rules driving review volume">
          <HorizontalBarChart rows={ruleRows.slice(0, 6)} labelKey="rule_name" valueKey="item_count" />
        </ChartPanel>
        <ChartPanel title="Detection quality mix">
          <QualityDonut rows={qualityRows.slice(0, 6)} />
        </ChartPanel>
      </section>
    </div>
  );
}

function MetricChartTile({
  label,
  value,
  detail,
  icon,
  tone,
  share
}: {
  label: string;
  value: number;
  detail: string;
  icon: ReactNode;
  tone: "rose" | "blue" | "violet" | "emerald";
  share: number;
}) {
  const toneClasses = {
    rose: "text-rose-700 bg-rose-50 border-rose-100",
    blue: "text-blue-700 bg-blue-50 border-blue-100",
    violet: "text-violet-700 bg-violet-50 border-violet-100",
    emerald: "text-emerald-700 bg-emerald-50 border-emerald-100"
  }[tone];
  const color = {
    rose: "#f43f5e",
    blue: "#3b6cff",
    violet: "#7b5cff",
    emerald: "#22c55e"
  }[tone];

  return (
    <section className="panel">
      <div className="panel-body grid grid-cols-[1fr_auto] items-center gap-3 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{value.toLocaleString()}</p>
          <p className="mt-0.5 text-xs font-medium text-slate-500">{detail}</p>
        </div>
        <div className="relative">
          <MiniRing value={share} color={color} />
          <span className={`absolute inset-0 m-auto inline-flex size-9 items-center justify-center rounded-full border ${toneClasses}`}>{icon}</span>
        </div>
      </div>
    </section>
  );
}

function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel min-h-0">
      <div className="panel-header py-2">
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <div className="panel-body h-[15.25rem]">{children}</div>
    </section>
  );
}

function MonthlyBars({ rows }: { rows: Array<{ nominal_period: string; open_exceptions: number }> }) {
  if (rows.length === 0) {
    return <EmptyChart>No monthly trend yet.</EmptyChart>;
  }

  const max = Math.max(...rows.map((row) => row.open_exceptions), 1);

  return (
    <div className="flex h-full items-end gap-3">
      {rows.map((row, index) => (
        <div key={row.nominal_period} className="flex h-full flex-1 flex-col justify-end gap-2 text-center">
          <div className="flex min-h-0 flex-1 items-end rounded-t-2xl bg-blue-50/70 p-1">
            <div
              className="w-full rounded-t-xl bg-gradient-to-t from-[#3b6cff] via-[#37cde7] to-[#b79cff] shadow-[0_10px_24px_rgba(59,108,255,0.20)]"
              style={{ height: `${Math.max(9, (row.open_exceptions / max) * 100)}%`, opacity: 0.78 + index * 0.018 }}
              title={`${row.nominal_period}: ${row.open_exceptions}`}
            />
          </div>
          <div>
            <p className="text-xs font-semibold text-ink">{row.open_exceptions}</p>
            <p className="text-[11px] font-medium text-slate-500">{row.nominal_period}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function HorizontalBarChart({
  rows,
  labelKey,
  valueKey
}: {
  rows: Array<Record<string, string | number>>;
  labelKey: string;
  valueKey: string;
}) {
  if (rows.length === 0) {
    return <EmptyChart>No rule trend yet.</EmptyChart>;
  }

  const max = Math.max(...rows.map((row) => Number(row[valueKey] ?? 0)), 1);

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      {rows.map((row, index) => {
        const value = Number(row[valueKey] ?? 0);
        return (
          <div key={`${String(row[labelKey])}-${index}`} className="grid grid-cols-[minmax(8.4rem,1.18fr)_minmax(6.2rem,1fr)_2.2rem] items-center gap-2 text-[11px]">
            <span className="min-w-0 leading-tight font-semibold text-slate-700" title={String(row[labelKey])}>
              {String(row[labelKey])}
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <span
                className="block h-full rounded-full shadow-[0_0_14px_rgba(91,108,255,0.20)]"
                style={{
                  width: `${Math.max(6, (value / max) * 100)}%`,
                  background: `linear-gradient(90deg, ${chartColors[index % chartColors.length]}, ${chartColors[(index + 1) % chartColors.length]})`
                }}
              />
            </span>
            <span className="text-right text-[11px] font-semibold text-ink">{value}</span>
          </div>
        );
      })}
    </div>
  );
}

function QualityDonut({ rows }: { rows: Array<{ outcome: string; item_count: number }> }) {
  if (rows.length === 0) {
    return <EmptyChart>No quality trend yet.</EmptyChart>;
  }

  const total = Math.max(rows.reduce((sum, row) => sum + row.item_count, 0), 1);
  let offset = 25;

  return (
    <div className="grid h-full grid-cols-[8rem_1fr] items-center gap-4">
      <svg className="size-32 -rotate-90" viewBox="0 0 120 120" role="img" aria-label="Detection quality mix chart">
        <circle cx="60" cy="60" r="42" fill="none" stroke="#e7eefb" strokeWidth="18" />
        {rows.map((row, index) => {
          const length = (row.item_count / total) * 264;
          const segment = (
            <circle
              key={row.outcome}
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={chartColors[index % chartColors.length]}
              strokeDasharray={`${length} ${264 - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              strokeWidth="18"
            />
          );
          offset += length;
          return segment;
        })}
      </svg>
      <div className="space-y-2">
        <p className="text-2xl font-semibold text-ink">{total.toLocaleString()}</p>
        <p className="text-[11px] font-semibold uppercase text-slate-500">review outcomes</p>
        <div className="space-y-1.5">
          {rows.slice(0, 4).map((row, index) => (
            <div key={row.outcome} className="flex items-center gap-2 text-[11px] font-medium leading-tight text-slate-700">
              <span className="size-2 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
              <span className="min-w-0 flex-1">{row.outcome}</span>
              <span className="ml-auto font-semibold text-ink">{row.item_count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniRing({ value, color }: { value: number; color: string }) {
  const clamped = Math.max(0.04, Math.min(1, value));
  const length = clamped * 100;

  return (
    <svg className="size-16 -rotate-90" viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r="16" fill="none" stroke="#e7eefb" strokeWidth="4" />
      <circle
        cx="21"
        cy="21"
        r="16"
        fill="none"
        stroke={color}
        strokeDasharray={`${length} ${100 - length}`}
        strokeLinecap="round"
        strokeWidth="4"
      />
    </svg>
  );
}

function EmptyChart({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-white/58 text-sm font-medium text-slate-600">
      {children}
    </div>
  );
}
