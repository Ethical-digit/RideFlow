import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdminListVehicles, getAdminListVehiclesQueryKey, useAdminCreateVehicle, useAdminUpdateVehicle, type Vehicle, type TransportMode } from "@workspace/api-client-react";
import { Plus, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageTitle } from "@/components/shells";
import { DataTable, ActiveToggle, Field } from "@/components/admin-kit";
import { errMsg } from "@/lib/format";

export default function VehiclesPage() {
  const q = useAdminListVehicles({ query: { queryKey: getAdminListVehiclesQueryKey() } });
  const update = useAdminUpdateVehicle();
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Vehicle | "new" | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: getAdminListVehiclesQueryKey() });
  return (
    <div>
      <PageTitle title="Vehicles" sub="Buses and tricycles available for dispatch." right={<button className="rf-btn rf-btn-primary" onClick={() => setEdit("new")} data-testid="button-add-vehicle"><Plus size={18} /> Add vehicle</button>} />
      <DataTable loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={!q.data?.length} head={["Code", "Mode", "Seats", "Status", ""]}>
        {q.data?.map((v) => (
          <tr key={v.id} data-testid={`row-vehicle-${v.id}`}>
            <td className="px-4 py-3 font-mono font-bold">{v.code}</td>
            <td className="px-4 py-3 text-xs font-bold">{v.mode}</td>
            <td className="px-4 py-3 tnum font-semibold">{v.seats}</td>
            <td className="px-4 py-3"><ActiveToggle id={String(v.id)} checked={v.active} onChange={(a) => update.mutate({ id: v.id, data: { active: a } }, { onSuccess: refresh })} /></td>
            <td className="px-4 py-3 text-right"><button className="inline-grid h-10 w-10 place-items-center rounded-lg hover:bg-slate-100" onClick={() => setEdit(v)} aria-label="Edit" data-testid={`button-edit-vehicle-${v.id}`}><Pencil size={16} /></button></td>
          </tr>
        ))}
      </DataTable>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle className="font-display">{edit === "new" ? "Add vehicle" : "Edit vehicle"}</DialogTitle><DialogDescription>Seats: 1 to 120.</DialogDescription></DialogHeader>
          {edit && <VehicleForm key={edit === "new" ? "new" : edit.id} init={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={refresh} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VehicleForm({ init, onClose, onDone }: { init: Vehicle | null; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ code: init?.code ?? "", mode: (init?.mode ?? "BUS") as TransportMode, seats: String(init?.seats ?? 18) });
  const [err, setErr] = useState<string | null>(null);
  const create = useAdminCreateVehicle(); const update = useAdminUpdateVehicle();
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    const seats = Number(f.seats);
    if (f.code.trim().length < 2) return setErr("Code needs at least 2 characters.");
    if (!Number.isInteger(seats) || seats < 1 || seats > 120) return setErr("Seats must be 1 to 120.");
    const data = { code: f.code.trim().toUpperCase(), mode: f.mode, seats };
    const opts = { onSuccess: () => { onDone(); onClose(); }, onError: (x: unknown) => setErr(errMsg(x)) };
    if (init) update.mutate({ id: init.id, data }, opts); else create.mutate({ data: { ...data, active: true } }, opts);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Code"><input className="rf-input font-mono uppercase" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} data-testid="input-vehicle-code" /></Field>
        <Field label="Mode"><select className="rf-input" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as TransportMode })} data-testid="select-vehicle-mode"><option value="BUS">BUS</option><option value="TRICYCLE">TRICYCLE</option></select></Field>
        <Field label="Seats"><input type="number" min={1} max={120} className="rf-input tnum" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} data-testid="input-vehicle-seats" /></Field>
      </div>
      {err && <p className="text-sm font-medium text-red-700">{err}</p>}
      <button className="rf-btn rf-btn-primary w-full" disabled={create.isPending || update.isPending} data-testid="button-save-vehicle">Save vehicle</button>
    </form>
  );
}
