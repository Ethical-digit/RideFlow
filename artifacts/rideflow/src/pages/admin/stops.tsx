import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { useAdminListStops, getAdminListStopsQueryKey, useAdminCreateStop, useAdminUpdateStop, useGetStopQr, getGetStopQrQueryKey, getListStopsQueryKey, type Stop } from "@workspace/api-client-react";
import { Plus, Pencil, QrCode, Printer } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageTitle } from "@/components/shells";
import { DataTable, ActiveToggle, Field } from "@/components/admin-kit";
import { Skel, ErrorState } from "@/components/states";
import { errMsg, fmtTime } from "@/lib/format";

export default function StopsPage() {
  const q = useAdminListStops({ query: { queryKey: getAdminListStopsQueryKey() } });
  const update = useAdminUpdateStop();
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Stop | "new" | null>(null);
  const [qr, setQr] = useState<Stop | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: getAdminListStopsQueryKey() }); qc.invalidateQueries({ queryKey: getListStopsQueryKey() }); };

  return (
    <div>
      <PageTitle title="Stops" sub="Pickup points with rotating check-in QR codes." right={<button className="rf-btn rf-btn-primary" onClick={() => setEdit("new")} data-testid="button-add-stop"><Plus size={18} /> Add stop</button>} />
      <DataTable loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={!q.data?.length} head={["Code", "Name", "Coordinates", "Status", ""]}>
        {q.data?.map((s) => (
          <tr key={s.id} data-testid={`row-stop-${s.id}`}>
            <td className="px-4 py-3 font-mono font-bold">{s.code}</td>
            <td className="px-4 py-3 font-semibold">{s.name}</td>
            <td className="px-4 py-3 text-xs text-slate-500 tnum">{s.lat != null && s.lng != null ? `${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}` : "—"}</td>
            <td className="px-4 py-3"><ActiveToggle id={String(s.id)} checked={s.active} onChange={(v) => update.mutate({ id: s.id, data: { active: v } }, { onSuccess: refresh })} /></td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
              <button className="rf-btn rf-btn-ghost min-h-[40px] px-3 text-sm" onClick={() => setQr(s)} data-testid={`button-qr-${s.id}`}><QrCode size={16} /> Check-in QR</button>
              <button className="ml-1 inline-grid h-10 w-10 place-items-center rounded-lg hover:bg-slate-100" onClick={() => setEdit(s)} aria-label="Edit" data-testid={`button-edit-stop-${s.id}`}><Pencil size={16} /></button>
            </td>
          </tr>
        ))}
      </DataTable>
      <StopDialog stop={edit} onClose={() => setEdit(null)} onDone={refresh} />
      <QrDialog stop={qr} onClose={() => setQr(null)} />
    </div>
  );
}

function StopDialog({ stop, onClose, onDone }: { stop: Stop | "new" | null; onClose: () => void; onDone: () => void }) {
  const isNew = stop === "new";
  const init = stop && stop !== "new" ? stop : null;
  const key = init ? init.id : "new";
  return (
    <Dialog open={!!stop} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle className="font-display">{isNew ? "Add stop" : "Edit stop"}</DialogTitle><DialogDescription>Stop codes appear on printed QR posters.</DialogDescription></DialogHeader>
        {stop && <StopForm key={key} init={init} onClose={onClose} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function StopForm({ init, onClose, onDone }: { init: Stop | null; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ code: init?.code ?? "", name: init?.name ?? "", lat: init?.lat?.toString() ?? "", lng: init?.lng?.toString() ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const create = useAdminCreateStop(); const update = useAdminUpdateStop();
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (f.code.trim().length < 2 || f.name.trim().length < 2) return setErr("Code and name need at least 2 characters.");
    const data = { code: f.code.trim().toUpperCase(), name: f.name.trim(), lat: f.lat ? Number(f.lat) : null, lng: f.lng ? Number(f.lng) : null };
    const opts = { onSuccess: () => { onDone(); onClose(); }, onError: (x: unknown) => setErr(errMsg(x)) };
    if (init) update.mutate({ id: init.id, data }, opts); else create.mutate({ data: { ...data, active: true } }, opts);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code"><input className="rf-input font-mono uppercase" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} data-testid="input-stop-code" /></Field>
        <Field label="Name"><input className="rf-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-stop-name" /></Field>
        <Field label="Latitude"><input className="rf-input" inputMode="decimal" value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value })} data-testid="input-stop-lat" /></Field>
        <Field label="Longitude"><input className="rf-input" inputMode="decimal" value={f.lng} onChange={(e) => setF({ ...f, lng: e.target.value })} data-testid="input-stop-lng" /></Field>
      </div>
      {err && <p className="text-sm font-medium text-red-700">{err}</p>}
      <button className="rf-btn rf-btn-primary w-full" disabled={create.isPending || update.isPending} data-testid="button-save-stop">Save stop</button>
    </form>
  );
}

function QrDialog({ stop, onClose }: { stop: Stop | null; onClose: () => void }) {
  const id = stop?.id ?? 0;
  const q = useGetStopQr(id, { query: { enabled: !!stop, queryKey: getGetStopQrQueryKey(id), refetchInterval: 60000 } });
  return (
    <Dialog open={!!stop} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader className="no-print"><DialogTitle className="font-display">Check-in QR</DialogTitle><DialogDescription>Refreshes every 60 seconds. Display on a screen or print.</DialogDescription></DialogHeader>
        {q.isLoading ? <Skel className="mx-auto h-72 w-72" /> : q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : q.data && (
          <div className="flex flex-col items-center text-center" data-testid="panel-stop-qr">
            <p className="font-display text-2xl font-extrabold">{q.data.stopName}</p>
            <p className="font-mono text-lg font-bold text-[#1a56db]">{q.data.stopCode}</p>
            <div className="mt-3 rounded-2xl border-4 border-[#1a56db] bg-white p-4"><QRCodeSVG value={q.data.checkinUrl} size={260} level="M" data-testid="img-stop-qr" /></div>
            <p className="mt-3 font-display font-bold">Scan with OAU RideFlow to check in</p>
            <p className="mt-1 break-all font-mono text-[11px] text-slate-500" data-testid="text-checkin-url">{q.data.checkinUrl}</p>
            <p className="mt-1 text-xs text-slate-500">Token rotates every {q.data.rotatesEverySeconds}s · expires {fmtTime(q.data.expiresAt)}</p>
            <button className="no-print mt-4 rf-btn rf-btn-primary w-full" onClick={() => window.print()} data-testid="button-print-qr"><Printer size={18} /> Print</button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
