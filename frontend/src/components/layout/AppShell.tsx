import { NavLink, Navigate, Outlet } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { Activity, BarChart3, Bot, Cpu, FileCheck, FlaskConical, Layers, Share2, ShieldAlert, Sliders } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { AgentAction, StreamStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LiveDot, fmtNum } from "@/components/df/kit";

const NAV = [
  { title: "Data Engines", items: [
    { name: "Overview & Live Twin", path: "/", icon: Activity, id: "overview" },
    { name: "Synthetic Factory", path: "/factory", icon: Cpu, id: "factory" },
    { name: "Medallion Pipelines", path: "/pipelines", icon: Layers, id: "pipelines" },
    { name: "Enterprise Analytics", path: "/kpis", icon: BarChart3, id: "kpis" },
  ] },
  { title: "Intelligence & AI", items: [
    { name: "What-If Simulator", path: "/simulator", icon: Sliders, id: "simulator" },
    { name: "XAI Investigations", path: "/xai", icon: ShieldAlert, id: "xai" },
    { name: "Knowledge Graph", path: "/knowledge-graph", icon: Share2, id: "knowledge-graph" },
    { name: "ML Laboratory", path: "/ml-lab", icon: FlaskConical, id: "ml-lab" },
  ] },
  { title: "Operations & Control", items: [
    { name: "Autonomous DataOps", path: "/dataops", icon: Bot, id: "dataops" },
    { name: "Governance & Faults", path: "/governance", icon: FileCheck, id: "governance" },
  ] },
];

function Shell() {
  const stream = useQuery({ queryKey: ["stream"], queryFn: () => apiGet<StreamStatus>("/pipelines/stream"), refetchInterval: 5000 });
  const pending = useQuery({ queryKey: ["actions", "pending_approval"], queryFn: () => apiGet<AgentAction[]>("/dataops/actions?status=pending_approval"), refetchInterval: 10000 });
  const pendingCount = pending.data?.length ?? 0;
  const lag = stream.data?.consumer_lag ?? 0;

  return (
    <div className="flex min-h-svh bg-[#0B0E14] text-slate-200">
      <aside className="sticky top-0 hidden h-svh w-[248px] shrink-0 flex-col border-r border-[#1E293B] bg-[#0E131D] lg:flex" data-testid="sidebar">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="grid size-8 place-items-center rounded-md bg-sky-600 font-heading text-sm font-bold text-white">DF</div>
          <div>
            <p className="font-heading text-sm font-semibold tracking-wide text-slate-50">DATAFORGE</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">Data Simulation & Intelligence</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {NAV.map((sec) => (
            <div key={sec.title} className="mt-4">
              <p className="px-2 pb-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">{sec.title}</p>
              {sec.items.map((it) => (
                <NavLink key={it.path} to={it.path} end={it.path === "/"} data-testid={`nav-item-${it.id}`}
                  className={({ isActive }) => cn("group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors duration-150",
                    isActive ? "bg-[#182234] text-slate-50 shadow-[inset_2px_0_0_#0284C7]" : "text-slate-400 hover:bg-[#121824] hover:text-slate-200")}>
                  <it.icon className="size-4 shrink-0" aria-hidden />
                  <span className="flex-1">{it.name}</span>
                  {it.id === "dataops" && pendingCount > 0 && (
                    <span className="rounded bg-amber-500/15 px-1.5 font-mono text-[10px] text-amber-300" data-testid="nav-pending-badge">{pendingCount}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-[#1E293B]/80 bg-[#0B0E14]/85 px-4 py-3 backdrop-blur-xl lg:px-8" data-testid="topbar">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="grid size-7 place-items-center rounded bg-sky-600 text-xs font-bold text-white">DF</div>
          </div>
          <div className="flex items-center gap-2 text-xs" data-testid="system-status">
            <LiveDot />
            <span className="font-mono uppercase tracking-wider text-emerald-300">{lag > 0 ? "Streaming" : "Healthy"}</span>
          </div>
          <div className="hidden items-center gap-4 font-mono text-[11px] text-slate-400 md:flex">
            <span data-testid="topbar-events-total">events {fmtNum(stream.data?.events_total)}</span>
            <span data-testid="topbar-consumer-lag">lag {fmtNum(lag)}</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {pendingCount > 0 && (
              <NavLink to="/dataops" data-testid="topbar-pending-approvals" className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-300 transition-colors hover:bg-amber-500/20">
                {pendingCount} pending approval{pendingCount > 1 ? "s" : ""}
              </NavLink>
            )}
            <div data-testid="user-menu"><UserButton /></div>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-[#1E293B] px-3 py-2 lg:hidden" data-testid="mobile-nav">
          {NAV.flatMap((s) => s.items).map((it) => (
            <NavLink key={it.path} to={it.path} end={it.path === "/"} data-testid={`mobile-nav-${it.id}`}
              className={({ isActive }) => cn("whitespace-nowrap rounded px-2.5 py-1.5 text-xs", isActive ? "bg-[#182234] text-white" : "text-slate-400")}>{it.name}</NavLink>
          ))}
        </nav>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8"><Outlet /></main>
      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <>
      <Show when="signed-in"><Shell /></Show>
      <Show when="signed-out"><Navigate to="/sign-in" replace /></Show>
    </>
  );
}
