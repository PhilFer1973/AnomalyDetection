import type { CSSProperties, ReactNode } from "react";

type MetricTileProps = {
  label: string;
  value: string | number;
  tone?: "neutral" | "good" | "caution" | "control";
  icon?: ReactNode;
  detail?: string;
};

const toneStyles = {
  neutral: {
    glow: "linear-gradient(135deg, rgba(59,108,255,0.12), rgba(163,92,255,0.08))",
    line: "rgba(59,108,255,0.5)",
    icon: "#6B63FF",
    shadow: "rgba(107,99,255,0.24)"
  },
  good: {
    glow: "linear-gradient(135deg, rgba(94,215,183,0.16), rgba(63,211,232,0.1))",
    line: "rgba(49,196,141,0.55)",
    icon: "#31C48D",
    shadow: "rgba(49,196,141,0.22)"
  },
  caution: {
    glow: "linear-gradient(135deg, rgba(245,184,78,0.16), rgba(255,122,115,0.09))",
    line: "rgba(245,184,78,0.62)",
    icon: "#A35CFF",
    shadow: "rgba(163,92,255,0.24)"
  },
  control: {
    glow: "linear-gradient(135deg, rgba(63,211,232,0.16), rgba(91,108,255,0.12))",
    line: "rgba(63,211,232,0.58)",
    icon: "#3B6CFF",
    shadow: "rgba(59,108,255,0.22)"
  }
};

export default function MetricTile({ label, value, tone = "neutral", icon, detail }: MetricTileProps) {
  const style = {
    "--metric-glow": toneStyles[tone].glow,
    "--metric-line": toneStyles[tone].line,
    "--metric-icon-color": toneStyles[tone].icon,
    "--metric-shadow": toneStyles[tone].shadow
  } as CSSProperties;

  return (
    <div className="metric-card px-5 py-4" style={style}>
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
          </div>
          {icon && <div className="metric-icon shrink-0">{icon}</div>}
        </div>
        {detail && <p className="mt-3 text-xs font-semibold text-control">{detail}</p>}
      </div>
    </div>
  );
}
