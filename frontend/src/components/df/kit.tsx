import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from "lucide-react";

export const fmtMoney = (v: number | null | undefined, compact = true) =>
  v == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: compact ? "compact" : "standard", maximumFractionDigits: compact ? 1 : 0 }).format(v);
export const fmtNum = (v: number | null | undefined) =>
  v == null ? "—" : new Intl.NumberFormat("en-US", { notation: v > 99999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(v);
export const fmtPct = (v: number | null | undefined, digits = 1) => (v == null ? "—" : `${(v * 100).toFixed(digits)}%`);
export const fmtDelta = (v: number | null | undefined) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);
export const fmtTime = (v: string | null | undefined) => (v ? new Date(v).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export const CHART = { blue: "#0284C7", cyan: "#06B6D4", green: "#10B981", amber: "#F59E0B", rose: "#F43F5E", indigo: "#6366F1", grid: "#1E293B", axis: "#64748B" };
export const tooltipStyle = { background: "#0E131D", border: "1px solid #334155", borderRadius: 6, fontSize: 12, color: "#E2E8F0" };

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between animate-forge-rise">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sky-400">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-50 lg:text-[34px]" data-testid="page-title">{title}</h1>
        <p className="mt-2 text-sm text-slate-400">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, testId }: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; className?: string; testId?: string }) {
  return (
    <section data-testid={testId} className={cn("rounded-lg border border-[#1E293B] bg-[#121824] animate-forge-rise", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-[#1E293B] px-4 py-3">
          <div>
            {title && <h3 className="text-sm font-semibold text-slate-100">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, delta, hint, testId, accent = "sky" }: { label: string; value: string; delta?: number | null; hint?: string; testId: string; accent?: "sky" | "emerald" | "amber" | "rose" }) {
  const bar = { sky: "bg-sky-500", emerald: "bg-emerald-500", amber: "bg-amber-500", rose: "bg-rose-500" }[accent];
  return (
    <div data-testid={testId} className="group relative overflow-hidden rounded-lg border border-[#1E293B] bg-[#121824] p-4 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#334155]">
      <span className={cn("absolute left-0 top-0 h-full w-[3px]", bar)} />
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-50" data-testid={`${testId}-value`}>{value}</p>
      <div className="mt-1.5 flex items-center gap-2 text-xs">
        {delta != null && (
          <span className={cn("font-mono", delta >= 0 ? "text-emerald-400" : "text-rose-400")}>{fmtDelta(delta)}</span>
        )}
        {hint && <span className="text-slate-500">{hint}</span>}
      </div>
    </div>
  );
}

const STATUS_STYLE: Record<string, { cls: string; icon: typeof Info }> = {
  ok: { cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300", icon: CheckCircle2 },
  warn: { cls: "border-amber-500/30 bg-amber-500/10 text-amber-300", icon: AlertTriangle },
  bad: { cls: "border-rose-500/30 bg-rose-500/10 text-rose-300", icon: XCircle },
  pending: { cls: "border-sky-500/30 bg-sky-500/10 text-sky-300", icon: Clock },
  info: { cls: "border-slate-500/30 bg-slate-500/10 text-slate-300", icon: Info },
};
const STATUS_MAP: Record<string, keyof typeof STATUS_STYLE> = {
  completed: "ok", healthy: "ok", executed: "ok", resolved: "ok", recovered: "ok", succeeded: "ok", delivered: "ok", investigated: "ok", noop: "info",
  running: "pending", queued: "pending", pending_approval: "pending", investigating: "pending", in_transit: "pending", shipped: "pending", placed: "pending", paid: "pending",
  watch: "warn", medium: "warn", attention: "warn", warning: "warn", high: "bad", returned: "warn",
  failed: "bad", critical: "bad", drifted: "bad", rejected: "bad", open: "warn", cancelled: "bad", injected: "bad", degraded: "bad",
  low: "info", info: "info", superseded: "info",
};

export function StatusBadge({ status, testId }: { status: string; testId?: string }) {
  const s = STATUS_STYLE[STATUS_MAP[status] ?? "info"];
  const Icon = s.icon;
  return (
    <span data-testid={testId} className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider", s.cls)}>
      <Icon className="size-3" aria-hidden />
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function TierPill({ layer }: { layer: string }) {
  const cls = layer === "bronze" ? "bg-[#2A1810] text-[#FB923C] border-[#FB923C]/30" : layer === "silver" ? "bg-[#1E293B] text-[#CBD5E1] border-[#94A3B8]/30" : layer === "gold" ? "bg-[#261E08] text-[#FACC15] border-[#FACC15]/30" : "bg-slate-800 text-slate-300 border-slate-600";
  return <span className={cn("rounded border px-2 py-0.5 font-mono text-[10px] uppercase", cls)}>{layer}</span>;
}

export function Empty({ text, testId }: { text: string; testId?: string }) {
  return <p data-testid={testId} className="rounded border border-dashed border-[#1E293B] px-4 py-6 text-center text-xs text-slate-500">{text}</p>;
}

export function LiveDot() {
  return <span className="inline-block size-2 rounded-full bg-emerald-400 animate-forge-pulse" aria-hidden />;
}

export const thCls = "px-3 py-2 text-left font-mono text-[10px] uppercase tracking-wider text-slate-500 bg-[#0E131D] border-b border-[#1E293B]";
export const tdCls = "px-3 py-2 font-mono text-xs text-slate-200 border-b border-[#1E293B]/60";
