import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdminListRoutes, getAdminListRoutesQueryKey, useAdminCreateRoute, useAdminUpdateRoute, useAdminListStops, getAdminListStopsQueryKey, getListRoutesQueryKey, type RouteItem, type TransportMode } from "@workspace/api-client-react";
import { Plus, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageTitle } from "@/components/shells";
import { DataTable, ActiveToggle, Field } from "@/components/admin-kit";
import { errMsg } from "@/lib/format";

export default function RoutesPage() {
  const q = useAdminListRoutes({ query: { queryKey: getAdminListRoutesQueryKey() } });
  const update = useAdminUpdateRoute();
  const qc = useQueryClient();
  const [edit, setEdit] = useState<RouteItem | "new" | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: getAdminListRoutesQueryKey() }); qc.invalidateQueries({ queryKey: getListRoutesQueryKey() }); };
  return (
    <div>
      <PageTitle title="Routes" sub="Where vehicles go and how many tickets each ride costs." right={<button className="rf-btn rf-btn-primary" onClick={() => setEdit("new")} data-testid="button-add-route"><Plus size={18} /> Add route</button>} />
      <DataTable loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={!q.data?.length} head={["Route", "From", "To", "Tickets", "Mode", "Status", ""]}>
        {q.data?.map((r) => (
          <tr key={r.id} data-testid={`row-route-${r.id}`}>
            <td className="px-4 py-3 font-semibold">{r.name}</td>
            <td className="px-4 py-3">{r.fromStopName} <span className="font-mono text-xs text-slate-400">{r.fromStopCode}</span></td>
            <td className="px-4 py-3">{r.toName}</td>
            <td className="px-4 py-3 font-display font-extrabold tnum text-amber-700">{r.ticketsRequired}</td>
            <td className="px-4 py-3 text-xs font-bold">{r.mode}</td>
            <td className="px-4 py-3"><ActiveToggle id={String(r.id)} checked={r.active} onChange={(v) => update.mutate({ id: r.id, data: { active: v } }, { onSuccess: refresh })} /></td>
            <td className="px-4 py-3 text-right"><button className="inline-grid h-10 w-10 place-items-center rounded-lg hover:bg-slate-100" onClick={() => setEdit(r)} aria-label="Edit" data-testid={`button-edit-route-${r.id}`}><Pencil size={16} /></button></td>
          </tr>
        ))}
      </DataTable>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle className="font-display">{edit === "new" ? "Add route" : "Edit route"}</DialogTitle><DialogDescription>Tickets required: 1 to 10.</DialogDescription></DialogHeader>
          {edit && <RouteForm key={edit === "new" ? "new" : edit.id} init={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={refresh} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RouteForm({ init, onClose, onDone }: { init: RouteItem | null; onClose: () => void; onDone: () => void }) {
  const stops = useAdminListStops({ query: { queryKey: getAdminListStopsQueryKey() } });
  const [f, setF] = useState({ name: init?.name ?? "", fromStopId: init?.fromStopId ?? 0, toName: init?.toName ?? "", ticketsRequired: String(init?.ticketsRequired ?? 1), mode: (init?.mode ?? "BUS") as TransportMode });
  const [err, setErr] = useState<string | null>(null);
  const create = useAdminCreateRoute(); const update = useAdminUpdateRoute();
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    const t = Number(f.ticketsRequired);
    if (f.name.trim().length < 2 || f.toName.trim().length < 2) return setErr("Name and destination need at least 2 characters.");
    if (!f.fromStopId) return setErr("Choose a starting stop.");
    if (!Number.isInteger(t) || t < 1 || t > 10) return setErr("Tickets required must be 1 to 10.");
    const data = { name: f.name.trim(), fromStopId: Number(f.fromStopId), toName: f.toName.trim(), ticketsRequired: t, mode: f.mode };
    const opts = { onSuccess: () => { onDone(); onClose(); }, onError: (x: unknown) => setErr(errMsg(x)) };
    if (init) update.mutate({ id: init.id, data }, opts); else create.mutate({ data: { ...data, active: true } }, opts);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Route name"><input className="rf-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-route-name" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From stop"><select className="rf-input" value={f.fromStopId} onChange={(e) => setF({ ...f, fromStopId: Number(e.target.value) })} data-testid="select-route-stop">
          <option value={0}>Select...</option>{stops.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="To"><input className="rf-input" value={f.toName} onChange={(e) => setF({ ...f, toName: e.target.value })} data-testid="input-route-to" /></Field>
        <Field label="Tickets required"><input type="number" min={1} max={10} className="rf-input tnum" value={f.ticketsRequired} onChange={(e) => setF({ ...f, ticketsRequired: e.target.value })} data-testid="input-route-tickets" /></Field>
        <Field label="Mode"><select className="rf-input" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as TransportMode })} data-testid="select-route-mode"><option value="BUS">BUS</option><option value="TRICYCLE">TRICYCLE</option></select></Field>
      </div>
      {err && <p className="text-sm font-medium text-red-700">{err}</p>}
      <button className="rf-btn rf-btn-primary w-full" disabled={create.isPending || update.isPending} data-testid="button-save-route">Save route</button>
    </form>
  );
}
