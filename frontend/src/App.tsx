import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CircleUserRound,
  FileDown,
  FileSearch,
  ListChecks,
  ShieldCheck,
  SlidersHorizontal,
  Settings2,
  Upload
} from "lucide-react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";

import AnalyticalReview from "./pages/AnalyticalReview";
import Dashboard from "./pages/Dashboard";
import Exports from "./pages/Exports";
import IngestionComparison from "./pages/IngestionComparison";
import ReviewDetail from "./pages/ReviewDetail";
import ReviewQueue from "./pages/ReviewQueue";
import RuleManagement from "./pages/RuleManagement";
import UploadGL from "./pages/UploadGL";
import ValidationReport from "./pages/ValidationReport";

const navigation = [
  { to: "/", label: "Dashboard", icon: BarChart3 },
  { to: "/upload", label: "Upload GL", icon: Upload },
  { to: "/review", label: "Review queue", icon: ListChecks },
  { to: "/analytical-review", label: "Analytical review", icon: FileSearch },
  { to: "/rules", label: "Rules", icon: Settings2 },
  { to: "/exports", label: "Exports", icon: FileDown }
];

export default function App() {
  const location = useLocation();
  const hideTopToolbar =
    location.pathname === "/" ||
    location.pathname.startsWith("/upload") ||
    location.pathname.startsWith("/review") ||
    location.pathname.startsWith("/analytical-review") ||
    location.pathname.startsWith("/rules") ||
    location.pathname.startsWith("/exports");

  return (
    <div className="app-shell text-ink">
      <aside className="sidebar-shell fixed inset-y-0 left-0 z-20 hidden w-72 border-r border-white/70 lg:block">
        <div className="border-b border-white/70 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="brand-mark flex size-12 items-center justify-center rounded-2xl text-white">
              <ShieldCheck size={24} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">GL Control</p>
              <h1 className="text-lg font-semibold text-ink">Anomaly Review</h1>
            </div>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  [
                    "nav-link",
                    isActive ? "nav-link-active" : ""
                  ].join(" ")
                }
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="absolute inset-x-3 bottom-4 rounded-2xl border border-white/70 bg-white/68 p-4 shadow-sm backdrop-blur">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <span className="size-2 rounded-full bg-mint shadow-[0_0_14px_rgba(94,215,183,0.9)]" />
            Local V1 workspace
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Validation first, review always, judgement stays with finance.</p>
        </div>
      </aside>

      <div className="relative z-10 lg:pl-72">
        <header className="border-b border-white/70 bg-white/76 px-5 py-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="brand-mark flex size-10 items-center justify-center rounded-2xl text-white">
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
            <h1 className="text-lg font-semibold">GL Anomaly Review</h1>
          </div>
        </header>
        <main className="mx-auto max-w-7xl space-y-6 px-5 py-6">
          {!hideTopToolbar && (
            <section className="top-toolbar px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="toolbar-control">
                  <Building2 size={16} aria-hidden="true" />
                  Group
                </span>
                <span className="toolbar-control">
                  <CalendarDays size={16} aria-hidden="true" />
                  06/2026
                </span>
                <button className="toolbar-control" type="button">
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  Filters
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="toolbar-control">
                  <Activity size={16} aria-hidden="true" />
                  Last updated local
                </span>
                <button className="toolbar-control" type="button" aria-label="Notifications">
                  <Bell size={16} aria-hidden="true" />
                </button>
                <span className="toolbar-control">
                  <CircleUserRound size={16} aria-hidden="true" />
                  Finance reviewer
                </span>
              </div>
            </section>
          )}
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadGL />} />
            <Route path="/validation" element={<ValidationReport />} />
            <Route path="/comparison" element={<IngestionComparison />} />
            <Route path="/review" element={<ReviewQueue />} />
            <Route path="/review/:id" element={<ReviewDetail />} />
            <Route path="/analytical-review" element={<AnalyticalReview />} />
            <Route path="/rules" element={<RuleManagement />} />
            <Route path="/exports" element={<Exports />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
