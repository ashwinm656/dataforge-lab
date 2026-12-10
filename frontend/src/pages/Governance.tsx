import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { AuditEntry, Catalog, Fault, Incident } from "@/lib/types";
import { Empty, PageHeader, Panel, StatusBadge, TierPill, fmtNum, fmtTime } from "@/components/df/kit";

export default function Governance() {
  const qc = useQueryClient();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => apiGet<Catalog>("/governance/catalog") });
  const incidents = useQuery({ queryKey: ["incidents"], queryFn: () => apiGet<Incident[]>("/governance/incidents?limit=30") });
  const audit = useQuery({ queryKey: ["audit"], queryFn: () => apiGet<AuditEntry[]>("/governance/audit?limit=40"), refetchInterval: 10000 });
  const faults = useQuery({ queryKey: ["faults"], queryFn: () => apiGet<Fault[]>("/ops/faults") });
  const inject = useMutation({ mutationFn: (kind: string) => apiPost<Fault>("/ops/faults", { kind, params: kind === "dirty_batch" ? { rows: 120 } : { events: 3000 } }),
    onSuccess: (f) => { toast.success(f.detail); ["faults", "audit"].forEach((k) => void qc.invalidateQueries({ queryKey: [k] })); }, onError: (e) => toast.error(errorMessage(e)) });

  return (
    <div>
      <PageHeader eyebrow="Governance, lineage & fault injection" title="Control the platform"
        description="Dataset catalog with schemas and medallion lineage, real fault injection into the event stream (malformed batches, event floods) that pipelines and agents must detect and recover from, open incidents, and an immutable audit trail." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Data catalog & lineage" testId="catalog-panel">
          <div className="max-h-80 space-y-1.5 overflow-y-auto">{catalog.data?.datasets.map((d) => (
            <div key={d.id} className="rounded border border-[#1E293B] bg-[#0E131D] px-3 py-2" data-testid="catalog-row">
              <div className="flex items-center justify-between"><span className="flex items-center gap-2"><TierPill layer={d.layer} /><span className="font-mono text-xs text-slate-200">{d.name}</span>{d.status === "degraded" && <StatusBadge status="degraded" />}</span><span className="font-mono text-[10px] text-slate-500">{fmtNum(d.row_count)} rows</span></div>
              <p className="mt-1 truncate font-mono text-[10px] text-slate-600">{d.schema_fields.join(", ")}</p>
            </div>))}</div>
          <div className="mt-3 flex flex-wrap gap-1.5" data-testid="lineage-edges">{catalog.data?.lineage.map((l) => <span key={`${l.source}-${l.target}`} className="rounded bg-[#182234] px-2 py-0.5 font-mono text-[10px] text-slate-400">{l.source} → {l.target}</span>)}</div>
        </Panel>
        <Panel className="xl:col-span-5" title="Fault injection sandbox" subtitle="Real faults — they flow through the stream and pipelines" testId="fault-injection-panel">
          <div className="grid gap-2">
            <Button variant="destructive" data-testid="fault-inject-dirty-btn" disabled={inject.isPending} onClick={() => inject.mutate("dirty_batch")}><Zap className="mr-1.5 size-4" />Inject malformed order batch (120 rows)</Button>
            <Button variant="outline" data-testid="fault-inject-flood-btn" disabled={inject.isPending} onClick={() => inject.mutate("event_flood")}><Zap className="mr-1.5 size-4" />Flood stream (3,000 events)</Button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">The Data Quality and Recovery agents detect these and propose approval-gated recovery in DataOps.</p>
          <div className="mt-3 space-y-1.5">{faults.data?.map((f) => <div key={f.id} className="flex items-center gap-2 border-b border-[#1E293B]/60 py-1 text-[11px]" data-testid="fault-row"><StatusBadge status={f.status} /><span className="truncate text-slate-400">{f.detail}</span></div>)}
            {!faults.data?.length && <Empty text="No faults injected." />}</div>
        </Panel>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="Incidents" testId="incidents-panel">
          <div className="max-h-96 overflow-y-auto">{incidents.data?.map((i) => (
            <div key={i.id} className="border-b border-[#1E293B]/60 py-1.5 text-xs" data-testid="incident-row"><div className="flex items-center gap-2"><StatusBadge status={i.severity} /><StatusBadge status={i.status} /><span className="text-slate-300">{i.title}</span></div>
              <p className="font-mono text-[10px] text-slate-600">{i.kind} · {i.entity_type} {i.entity_id?.slice(0, 16)} · {fmtTime(i.detected_at)}</p></div>))}</div>
        </Panel>
        <Panel title="Audit trail" testId="audit-panel">
          <div className="max-h-96 overflow-y-auto">{audit.data?.map((a) => (
            <div key={a.id} className="border-b border-[#1E293B]/60 py-1.5 font-mono text-[11px]" data-testid="audit-row"><span className="text-slate-500">{fmtTime(a.at)}</span> <span className="text-sky-300">{a.actor}</span> <span className="text-slate-400">{a.action}</span><p className="text-slate-300">{a.detail}</p></div>))}</div>
        </Panel>
      </div>
    </div>
  );
}
