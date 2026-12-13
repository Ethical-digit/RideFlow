import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMyQueue, getGetMyQueueQueryKey, useListStops, getListStopsQueryKey, useListRoutes, getListRoutesQueryKey,
  useJoinQueue, useCancelQueue, useCheckinQueue, useGetWallet, getGetWalletQueryKey, type MyQueueResponse, type RouteWithQueue,
} from "@workspace/api-client-react";
import { MapPin, QrCode, Users, Clock, X, Keyboard, Bus, Bike, ShieldCheck } from "lucide-react";
import { QueueBadge, DemoTag } from "@/components/status-badge";
import { PageSkeleton, ErrorState, EmptyState, Skel } from "@/components/states";
import { QrScanner } from "@/components/qr-scanner";
import { BoardingPass } from "@/components/boarding-pass";
import { errMsg, etaText, fmtTime } from "@/lib/format";

const STEPS = ["WAITING_REMOTE", "PRESENT", "CALLED", "BOARDED"];
const STEP_LABEL = ["Joined", "Checked in", "Called", "Boarded"];

export function parseCheckin(text: string): { stop: string; t: string } | null {
  try {
    const u = new URL(text, window.location.origin);
    const stop = u.searchParams.get("stop");
    const t = u.searchParams.get("t");
    if (stop && t) return { stop, t };
  } catch { /* ignore */ }
  return null;
}

export function getGeo(): Promise<{ lat: number | null; lng: number | null }> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ lat: null, lng: null });
    const done = (v: { lat: number | null; lng: number | null }) => resolve(v);
    const timer = setTimeout(() => done({ lat: null, lng: null }), 6000);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(timer); done({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { clearTimeout(timer); done({ lat: null, lng: null }); },
      { maximumAge: 60000, timeout: 5000 },
    );
  });
}

export default function QueuePage() {
  const [rejoin, setRejoin] = useState(false);
  const q = useGetMyQueue({ query: { queryKey: getGetMyQueueQueryKey(), refetchInterval: 5000 } });
  if (q.isLoading) return <PageSkeleton />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  const entry = q.data?.entry;
  const active = entry && ["WAITING_REMOTE", "PRESENT", "CALLED"].includes(entry.status);
  if (active) return <ActiveQueue data={q.data!} />;
  if (entry && !rejoin) return <FinishedQueue data={q.data!} onRejoin={() => setRejoin(true)} />;
  return <JoinQueue balance={q.data?.walletBalance ?? 0} />;
}

function FinishedQueue({ data, onRejoin }: { data: MyQueueResponse; onRejoin: () => void }) {
  const e = data.entry!;
  const tone = e.status === "BOARDED" ? "bg-emerald-600" : e.status === "MISSED" ? "bg-red-600" : "bg-slate-400";
  return (
    <div className="space-y-4 pb-4">
      <div className="rf-card overflow-hidden rf-in" data-testid="card-finished-queue">
        <div className={`${tone} h-2`} />
        <div className="p-5">
          <QueueBadge status={e.status} big />
          <p className="mt-3 font-display text-xl font-bold">{e.routeName}</p>
          <p className="text-sm text-slate-600">
            {e.status === "BOARDED" ? `Boarded at ${fmtTime(e.boardedAt)}. Safe trip.` : e.status === "MISSED" ? "Your call window expired before boarding." : "You left this queue."}
          </p>
        </div>
      </div>
      <button className="rf-btn rf-btn-primary w-full" onClick={onRejoin} data-testid="button-rejoin">Join another queue</button>
    </div>
  );
}

function JoinQueue({ balance }: { balance: number }) {
  const stops = useListStops({ query: { queryKey: getListStopsQueryKey() } });
  const [stopId, setStopId] = useState<number | null>(null);
  const firstId = stops.data?.[0]?.id;
  useEffect(() => { if (stopId == null && firstId != null) setStopId(firstId); }, [firstId, stopId]);
  const params = stopId != null ? { stopId } : undefined;
  const routes = useListRoutes(params, { query: { enabled: stopId != null, queryKey: getListRoutesQueryKey(params), refetchInterval: 10000 } });
  const join = useJoinQueue();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);

  const doJoin = (r: RouteWithQueue) => {
    setErr(null);
    join.mutate({ data: { routeId: r.id } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetMyQueueQueryKey() }),
      onError: (e) => setErr(errMsg(e, "Could not join this queue.")),
    });
  };

  return (
    <div className="space-y-5 pb-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Join a queue</h1>
        <p className="text-sm text-slate-600">Wallet: <span className="font-bold tnum">{balance}</span> tickets</p>
      </div>
      <div className="flex gap-2 rounded-xl border-l-4 border-[#1a56db] bg-blue-50 p-3 text-sm text-blue-900" data-testid="text-fairness">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        <span>Your place in line is set when you check in at the stop.</span>
      </div>
      <div>
        <label className="rf-label" htmlFor="stop">From stop</label>
        {stops.isLoading ? <Skel className="h-12 w-full" /> : stops.isError ? <ErrorState message={errMsg(stops.error)} onRetry={() => stops.refetch()} /> : (
          <select id="stop" className="rf-input font-semibold" value={stopId ?? ""} onChange={(e) => setStopId(Number(e.target.value))} data-testid="select-stop">
            {stops.data?.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
          </select>
        )}
      </div>
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="text-error">{err}</div>}
      <div className="space-y-3">
        <div className="flex items-center justify-between"><p className="rf-label mb-0">Routes</p><DemoTag /></div>
        {routes.isLoading ? <><Skel className="h-36 w-full" /><Skel className="h-36 w-full" /></> : routes.isError ? (
          <ErrorState message={errMsg(routes.error)} onRetry={() => routes.refetch()} />
        ) : !routes.data?.length ? (
          <EmptyState icon={<MapPin size={26} />} title="No routes from this stop" body="Try another stop. Routes appear here when operators open them." />
        ) : routes.data.map((r) => {
          const short = balance < r.ticketsRequired;
          const Icon = r.mode === "TRICYCLE" ? Bike : Bus;
          return (
            <div key={r.id} className="rf-card p-4 rf-in" data-testid={`card-route-${r.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"><Icon size={14} /> {r.mode}</p>
                  <p className="font-display text-lg font-bold leading-tight text-slate-900">{r.name}</p>
                  <p className="text-sm text-slate-600">to {r.toName}</p>
                </div>
                <div className="shrink-0 rounded-xl bg-amber-50 px-3 py-1.5 text-center"><p className="font-display text-2xl font-extrabold tnum text-amber-700">{r.ticketsRequired}</p><p className="text-[10px] font-bold uppercase text-amber-700">ticket{r.ticketsRequired > 1 ? "s" : ""}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
                <span className="flex items-center gap-1"><Users size={14} className="text-[#1a56db]" /><b className="tnum">{r.presentCount}</b> present</span>
                <span className="flex items-center gap-1"><Users size={14} className="text-slate-400" /><b className="tnum">{r.waitingRemoteCount}</b> waiting</span>
                <span className="flex items-center gap-1"><Clock size={14} />{etaText(r.eta)}</span>
              </div>
              {short ? (
                <Link href="/tickets" className="mt-3 rf-btn rf-btn-amber w-full" data-testid={`button-topup-${r.id}`}>Top up tickets (need {r.ticketsRequired})</Link>
              ) : (
                <button className="mt-3 rf-btn rf-btn-primary w-full" disabled={join.isPending} onClick={() => doJoin(r)} data-testid={`button-join-${r.id}`}>Join this queue</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActiveQueue({ data }: { data: MyQueueResponse }) {
  const e = data.entry!;
  const qc = useQueryClient();
  const cancel = useCancelQueue();
  const [confirm, setConfirm] = useState(false);
  const idx = STEPS.indexOf(e.status);
  const wallet = useGetWallet({ query: { queryKey: getGetWalletQueryKey() } });

  return (
    <div className="space-y-4 pb-4">
      <div className="rf-card p-5 rf-in" data-testid="card-queue-status">
        <div className="flex items-center justify-between">
          <QueueBadge status={e.status} big />
          <span className="text-xs text-slate-500">Joined {fmtTime(e.joinedAt)}</span>
        </div>
        <p className="mt-3 font-display text-xl font-extrabold text-slate-900">{e.routeName}</p>
        <p className="text-sm text-slate-600">{e.fromStopName} to {e.toName}</p>
        <div className="mt-5 grid grid-cols-4 gap-1.5" data-testid="progress-queue">
          {STEPS.map((s, i) => (
            <div key={s}>
              <div className={`h-2 rounded-full transition-colors duration-200 ${i < idx ? "bg-[#1a56db]" : i === idx ? (s === "CALLED" ? "bg-amber-400" : "bg-[#1a56db]") : "bg-slate-200"}`} />
              <p className={`mt-1.5 text-[10px] font-bold uppercase ${i <= idx ? "text-slate-800" : "text-slate-400"}`}>{STEP_LABEL[i]}</p>
            </div>
          ))}
        </div>
        {e.status !== "CALLED" && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-500">Position</p>
              <p className="font-display text-4xl font-extrabold tnum text-slate-900" data-testid="text-position">{data.position != null ? `#${data.position}` : "—"}</p>
              <p className="text-xs text-slate-500">among <span className="tnum">{data.totalPresent}</span> checked in</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-500">Wait</p>
              <p className="font-display text-lg font-bold leading-tight text-slate-900 mt-1" data-testid="text-eta">{etaText(data.eta)}</p>
              <p className="text-xs text-slate-500"><span className="tnum">{data.totalWaiting}</span> not yet at stop</p>
            </div>
          </div>
        )}
        {e.status === "WAITING_REMOTE" && <p className="mt-3 text-xs text-slate-500">You have no position yet. Check in at the stop to take your place in line.</p>}
      </div>

      {e.status === "CALLED" && <BoardingPass entry={e} />}
      {e.status === "WAITING_REMOTE" && <CheckinPanel boardCode={e.boardCode} />}
      {e.status === "PRESENT" && (
        <div className="rf-card p-4 text-sm text-slate-700">You're checked in{e.checkInAt ? ` since ${fmtTime(e.checkInAt)}` : ""}. Stay close; when a vehicle arrives your pass turns amber here.</div>
      )}

      {wallet.data && wallet.data.balance < e.ticketsNeeded && !e.paidAtStand && (
        <Link href="/tickets" className="block rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900" data-testid="link-low-balance">
          You need {e.ticketsNeeded} tickets to board but have {wallet.data.balance}. Top up now.
        </Link>
      )}

      {!confirm ? (
        <button className="rf-btn rf-btn-outline w-full text-slate-600" onClick={() => setConfirm(true)} data-testid="button-cancel-queue"><X size={18} /> Leave queue</button>
      ) : (
        <div className="rf-card p-4 rf-in">
          <p className="font-semibold text-slate-900">Leave this queue? You'll lose your place.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button className="rf-btn rf-btn-ghost" onClick={() => setConfirm(false)} data-testid="button-keep-place">Keep my place</button>
            <button className="rf-btn bg-red-600 text-white" disabled={cancel.isPending} data-testid="button-confirm-cancel"
              onClick={() => cancel.mutate(undefined, { onSuccess: () => { setConfirm(false); qc.invalidateQueries({ queryKey: getGetMyQueueQueryKey() }); } })}>
              {cancel.isPending ? "Leaving..." : "Leave"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CheckinPanel({ boardCode }: { boardCode: string }) {
  const [mode, setMode] = useState<"none" | "scan" | "manual">("none");
  const [stopCode, setStopCode] = useState("");
  const [token, setToken] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const checkin = useCheckinQueue();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();

  const submit = async (code: string, t: string) => {
    setErr(null);
    const geo = await getGeo();
    checkin.mutate({ data: { stopCode: code.trim().toUpperCase(), token: t.trim(), lat: geo.lat, lng: geo.lng } }, {
      onSuccess: () => { setMode("none"); qc.invalidateQueries({ queryKey: getGetMyQueueQueryKey() }); setLocation("/queue"); },
      onError: (e) => setErr(errMsg(e, "Check-in failed. The stop QR may have rotated; scan again.")),
    });
  };

  const onScan = (text: string) => {
    const p = parseCheckin(text);
    if (!p) { setErr("That QR isn't a RideFlow stop code."); setMode("none"); return; }
    setMode("none");
    submit(p.stop, p.t);
  };

  const manual = (e: FormEvent) => { e.preventDefault(); submit(stopCode, token); };
  const codeMemo = useMemo(() => boardCode.split(""), [boardCode]);

  return (
    <div className="space-y-3">
      {mode === "scan" ? (
        <div className="rf-card p-3 rf-in">
          <QrScanner onResult={onScan} />
          <button className="mt-3 rf-btn rf-btn-ghost w-full" onClick={() => setMode("none")} data-testid="button-close-scanner">Close camera</button>
        </div>
      ) : (
        <button className="rf-btn rf-btn-primary w-full min-h-[56px] text-lg" onClick={() => setMode("scan")} disabled={checkin.isPending} data-testid="button-checkin-scan">
          <QrCode size={22} /> {checkin.isPending ? "Checking in..." : "Check in at stop"}
        </button>
      )}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="text-checkin-error">{err}</div>}

      {mode === "manual" ? (
        <form onSubmit={manual} className="rf-card space-y-3 p-4 rf-in">
          <div><label className="rf-label" htmlFor="sc">Stop code</label><input id="sc" className="rf-input font-mono uppercase" value={stopCode} onChange={(e) => setStopCode(e.target.value)} required data-testid="input-stop-code" /></div>
          <div><label className="rf-label" htmlFor="tk">Token</label><input id="tk" className="rf-input font-mono" value={token} onChange={(e) => setToken(e.target.value)} required data-testid="input-token" /></div>
          <button className="rf-btn rf-btn-primary w-full" disabled={checkin.isPending} data-testid="button-submit-manual-checkin">Check in</button>
        </form>
      ) : (
        <button className="flex min-h-[48px] w-full items-center justify-center gap-2 text-sm font-semibold text-[#1a56db]" onClick={() => setMode("manual")} data-testid="button-manual-checkin"><Keyboard size={16} /> Enter stop code and token instead</button>
      )}

      <div className="rf-card p-4 text-center" data-testid="card-board-code">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Camera not working? Show my code to the marshal</p>
        <div className="mt-2 flex justify-center gap-1.5">
          {codeMemo.map((c, i) => <span key={i} className="grid h-12 w-10 place-items-center rounded-lg bg-slate-900 font-mono text-2xl font-extrabold text-white">{c}</span>)}
        </div>
      </div>
    </div>
  );
}
