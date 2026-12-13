import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetStaffQueue, getGetStaffQueueQueryKey, useStaffVehicleArrive, useStaffManualCheckin, useStaffAddWalkup, useStaffRemoveEntry,
  useAdminListVehicles, getAdminListVehiclesQueryKey, type QueueEntryDetail,
} from "@workspace/api-client-react";
import { Truck, UserPlus, MapPinCheck, UserX, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { PageTitle } from "@/components/shells";
import { RoutePicker } from "@/components/route-picker";
import { QueueBadge } from "@/components/status-badge";
import { ErrorState, Skel, EmptyState } from "@/components/states";
import { useCountdown, mmss } from "@/components/boarding-pass";
import { errMsg, fmtTime } from "@/lib/format";

function CallTimer({ at }: { at?: string | null }) {
  const s = useCountdown(at);
  return <span className="font-mono text-sm font-bold tnum text-amber-700">{s == null ? "" : mmss(s)}</span>;
}

export default function DispatchPage() {
  const [stopId, setStopId] = useState<number | null>(null);
  const [routeId, setRouteId] = useState<number | null>(null);
  const [arriveOpen, setArriveOpen] = useState(false);
  const [walkOpen, setWalkOpen] = useState(false);
  const [action, setAction] = useState<{ kind: "checkin" | "remove"; entry: QueueEntryDetail } | null>(null);
  const params = { routeId: routeId ?? 0 };
  const q = useGetStaffQueue(params, { query: { enabled: routeId != null, queryKey: getGetStaffQueueQueryKey(params), refetchInterval: 5000 } });
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: getGetStaffQueueQueryKey(params) });

  return (
    <div>
      <PageTitle title="Dispatch console" sub="Live queue, auto-refreshing every 5 seconds."
        right={<div className="flex gap-2">
          <button className="rf-btn rf-btn-outline" disabled={!routeId} onClick={() => setWalkOpen(true)} data-testid="button-add-walkup"><UserPlus size={18} /> Walk-up</button>
          <button className="rf-btn rf-btn-primary" disabled={!routeId} onClick={() => setArriveOpen(true)} data-testid="button-vehicle-arrived"><Truck size={18} /> Vehicle arrived</button>
        </div>} />
      <div className="rf-card mb-5 p-4"><RoutePicker stopId={stopId} setStopId={setStopId} routeId={routeId} setRouteId={setRouteId} /></div>

      {!routeId ? <EmptyState icon={<Users size={26} />} title="Pick a route" body="Choose the stop and route you're dispatching to see the live line." /> :
        q.isLoading ? <div className="grid gap-4 lg:grid-cols-2"><Skel className="h-64" /><Skel className="h-64" /></div> :
        q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : q.data && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Called", q.data.counts.called, "text-amber-600"], ["Present", q.data.counts.present, "text-[#1a56db]"], ["Waiting remote", q.data.counts.waitingRemote, "text-slate-600"], ["Boarded today", q.data.counts.boardedToday, "text-emerald-700"]].map(([l, v, c]) => (
              <div key={l as string} className="rf-card p-4"><p className="text-[11px] font-bold uppercase text-slate-500">{l}</p><p className={`font-display text-4xl font-extrabold tnum ${c}`} data-testid={`text-count-${(l as string).replace(" ", "-").toLowerCase()}`}>{v}</p></div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Called" tone="border-amber-400" items={q.data.called} render={(e) => (
              <><QueueBadge status="CALLED" /><CallTimer at={e.callExpiresAt} /><ActBtn label="No-show" icon={<UserX size={15} />} onClick={() => setAction({ kind: "remove", entry: e })} id={`remove-${e.id}`} danger /></>
            )} />
            <Section title="Present (by check-in time)" tone="border-[#1a56db]" items={q.data.present} numbered render={(e) => (
              <><span className="text-xs text-slate-500">{fmtTime(e.checkInAt)}</span><ActBtn label="Remove" icon={<UserX size={15} />} onClick={() => setAction({ kind: "remove", entry: e })} id={`remove-${e.id}`} danger /></>
            )} />
            <Section title="Waiting remote" tone="border-slate-300" items={q.data.waitingRemote} render={(e) => (
              <><ActBtn label="Check in" icon={<MapPinCheck size={15} />} onClick={() => setAction({ kind: "checkin", entry: e })} id={`checkin-${e.id}`} /><ActBtn label="Remove" icon={<UserX size={15} />} onClick={() => setAction({ kind: "remove", entry: e })} id={`remove-${e.id}`} danger /></>
            )} />
            <Section title="Recently boarded" tone="border-emerald-500" items={q.data.recentBoarded} render={(e) => (
              <span className="text-xs text-slate-500">{fmtTime(e.boardedAt)} {e.vehicleCode ?? ""}</span>
            )} />
          </div>
        </>
      )}
      {routeId && <ArriveDialog open={arriveOpen} onOpenChange={setArriveOpen} routeId={routeId} onDone={refresh} />}
      {routeId && <WalkupDialog open={walkOpen} onOpenChange={setWalkOpen} routeId={routeId} onDone={refresh} />}
      <ReasonDialog action={action} onClose={() => setAction(null)} onDone={refresh} />
    </div>
  );
}

function ActBtn({ label, icon, onClick, id, danger }: { label: string; icon: ReactNode; onClick: () => void; id: string; danger?: boolean }) {
  return <button onClick={onClick} data-testid={`button-${id}`} className={`inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold ${danger ? "text-red-700 hover:bg-red-50" : "text-[#1a56db] hover:bg-blue-50"}`}>{icon}{label}</button>;
}

function Section({ title, tone, items, render, numbered }: { title: string; tone: string; items: QueueEntryDetail[]; render: (e: QueueEntryDetail) => ReactNode; numbered?: boolean }) {
  return (
    <section className={`rf-card border-t-4 ${tone}`}>
      <div className="flex items-center justify-between px-4 py-3"><h2 className="font-display font-bold text-slate-900">{title}</h2><span className="tnum text-sm font-bold text-slate-500">{items.length}</span></div>
      {!items.length ? <p className="px-4 pb-5 text-sm text-slate-400">Nobody here right now.</p> : (
        <ul className="divide-y divide-slate-100">
          {items.map((e, i) => (
            <li key={e.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5" data-testid={`row-entry-${e.id}`}>
              {numbered && <span className="w-7 font-display font-extrabold tnum text-[#1a56db]">{i + 1}</span>}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">{e.passengerName}{e.paidAtStand && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Paid at stand</span>}</p>
                <p className="font-mono text-xs text-slate-500">{e.boardCode}{e.passengerPhone ? ` · ${e.passengerPhone}` : ""}</p>
              </div>
              <div className="flex items-center gap-1">{render(e)}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ArriveDialog({ open, onOpenChange, routeId, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; routeId: number; onDone: () => void }) {
  const vehicles = useAdminListVehicles({ query: { queryKey: getAdminListVehiclesQueryKey() } });
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [seats, setSeats] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const arrive = useStaffVehicleArrive();
  const { toast } = useToast();
  const active = (vehicles.data ?? []).filter((v) => v.active);

  const pick = (id: number) => { setVehicleId(id); const v = active.find((x) => x.id === id); if (v) setSeats(String(v.seats)); };
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!vehicleId) return setErr("Choose a vehicle.");
    const n = Number(seats);
    if (!n || n < 1 || n > 120) return setErr("Free seats must be between 1 and 120.");
    arrive.mutate({ data: { routeId, vehicleId, freeSeats: n } }, {
      onSuccess: (r) => { toast({ title: `${r.vehicleCode}: called ${r.calledCount} passenger${r.calledCount === 1 ? "" : "s"}` }); onDone(); onOpenChange(false); },
      onError: (x) => setErr(errMsg(x)),
    });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle className="font-display">Vehicle arrived</DialogTitle><DialogDescription>Calls the next passengers in check-in order.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="rf-label">Vehicle</label>
            {vehicles.isLoading ? <Skel className="h-12" /> : (
              <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {active.map((v) => (
                  <button type="button" key={v.id} onClick={() => pick(v.id)} data-testid={`button-vehicle-${v.id}`}
                    className={`min-h-[56px] rounded-xl border-2 px-2 text-left ${vehicleId === v.id ? "border-[#1a56db] bg-blue-50" : "border-slate-200"}`}>
                    <p className="font-mono text-sm font-bold">{v.code}</p><p className="text-[11px] text-slate-500">{v.mode} · {v.seats} seats</p>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div><label className="rf-label" htmlFor="seats">Free seats</label><input id="seats" type="number" inputMode="numeric" min={1} max={120} className="rf-input text-2xl font-bold tnum" value={seats} onChange={(e) => setSeats(e.target.value)} data-testid="input-free-seats" /></div>
          {err && <p className="text-sm font-medium text-red-700" data-testid="text-arrive-error">{err}</p>}
          <button className="rf-btn rf-btn-primary w-full" disabled={arrive.isPending} data-testid="button-call-next">{arrive.isPending ? "Calling..." : `Call next ${seats || "N"}`}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WalkupDialog({ open, onOpenChange, routeId, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; routeId: number; onDone: () => void }) {
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [paid, setPaid] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const add = useStaffAddWalkup();
  const { toast } = useToast();
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (name.trim().length < 2) return setErr("Enter the passenger's name.");
    add.mutate({ data: { name: name.trim(), routeId, paidAtStand: paid, ...(phone.trim() ? { phone: phone.trim() } : {}) } }, {
      onSuccess: () => { toast({ title: `${name.trim()} added to the line` }); setName(""); setPhone(""); onDone(); onOpenChange(false); },
      onError: (x) => setErr(errMsg(x)),
    });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle className="font-display">Add walk-up passenger</DialogTitle><DialogDescription>For passengers without the app. They join as present.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="rf-label" htmlFor="wn">Name</label><input id="wn" className="rf-input" value={name} onChange={(e) => setName(e.target.value)} data-testid="input-walkup-name" /></div>
          <div><label className="rf-label" htmlFor="wp">Phone (optional)</label><input id="wp" type="tel" className="rf-input" value={phone} onChange={(e) => setPhone(e.target.value)} data-testid="input-walkup-phone" /></div>
          <label className="flex min-h-[48px] items-center justify-between rounded-xl bg-slate-50 px-4"><span className="font-semibold">Paid at stand</span><Switch checked={paid} onCheckedChange={setPaid} data-testid="switch-paid-at-stand" /></label>
          {err && <p className="text-sm font-medium text-red-700">{err}</p>}
          <button className="rf-btn rf-btn-primary w-full" disabled={add.isPending} data-testid="button-submit-walkup">{add.isPending ? "Adding..." : "Add to line"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReasonDialog({ action, onClose, onDone }: { action: { kind: "checkin" | "remove"; entry: QueueEntryDetail } | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const checkin = useStaffManualCheckin();
  const remove = useStaffRemoveEntry();
  const pending = checkin.isPending || remove.isPending;
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!action) return;
    if (reason.trim().length < 2) return setErr("A reason is required for the audit log.");
    const opts = { onSuccess: () => { setReason(""); onDone(); onClose(); }, onError: (x: unknown) => setErr(errMsg(x)) };
    const data = { entryId: action.entry.id, reason: reason.trim() };
    if (action.kind === "checkin") checkin.mutate({ data }, opts); else remove.mutate({ data }, opts);
  };
  return (
    <Dialog open={!!action} onOpenChange={(o) => { if (!o) { setReason(""); setErr(null); onClose(); } }}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">{action?.kind === "checkin" ? "Manual check-in" : "Remove / no-show"}</DialogTitle>
          <DialogDescription>{action?.entry.passengerName} · {action?.entry.boardCode}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="rf-label" htmlFor="reason">Reason</label>
            <input id="reason" className="rf-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={action?.kind === "checkin" ? "Phone camera broken, verified in person" : "Did not show after call"} data-testid="input-reason" /></div>
          {err && <p className="text-sm font-medium text-red-700">{err}</p>}
          <button className={`rf-btn w-full ${action?.kind === "remove" ? "bg-red-600 text-white" : "rf-btn-primary"}`} disabled={pending} data-testid="button-confirm-action">{pending ? "Saving..." : action?.kind === "checkin" ? "Check in passenger" : "Remove passenger"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
