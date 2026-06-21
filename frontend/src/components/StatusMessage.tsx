import type { ReactNode } from "react";

type StatusMessageProps = {
  tone?: "info" | "success" | "warning" | "error";
  children: ReactNode;
};

const toneStyles = {
  info: "border-blue-200/80 bg-blue-50/80 text-blue-950 shadow-[0_12px_28px_rgba(59,108,255,0.08)]",
  success: "border-emerald-200/80 bg-emerald-50/85 text-emerald-950 shadow-[0_12px_28px_rgba(49,196,141,0.08)]",
  warning: "border-amber-200/80 bg-amber-50/85 text-amber-950 shadow-[0_12px_28px_rgba(245,184,78,0.08)]",
  error: "border-red-200/80 bg-red-50/85 text-red-950 shadow-[0_12px_28px_rgba(255,122,115,0.08)]"
};

export default function StatusMessage({ tone = "info", children }: StatusMessageProps) {
  return <div className={`rounded-2xl border px-4 py-3 text-sm backdrop-blur ${toneStyles[tone]}`}>{children}</div>;
}
