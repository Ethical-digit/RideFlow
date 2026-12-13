import { useState, type FormEvent } from "react";
import { useBoardPassenger, type BoardResponse } from "@workspace/api-client-react";
import { CheckCircle2, XCircle, ScanLine, Camera } from "lucide-react";
import { PageTitle } from "@/components/shells";
import { RoutePicker } from "@/components/route-picker";
import { QrScanner } from "@/components/qr-scanner";
import { errMsg, fmtTime } from "@/lib/format";

type Result = { ok: true; r: BoardResponse } | { ok: false; reason: string };

export default function ScanPage() {
  const [stopId, setStopId] = useState<number | null>(null);
  const [routeId, setRouteId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [camera, setCamera] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const board = useBoardPassenger();

  const send = (input: { token?: string; code?: string }) => {
    board.mutate({ data: { ...input, routeId } }, {
      onSuccess: (r) => setResult({ ok: true, r }),
      onError: (e) => setResult({ ok: false, reason: errMsg(e, "Pass could not be verified.") }),
    });
  };
  const onScan = (text: string) => {
    setCamera(false);
    const t = text.trim();
    if (/^[A-Za-z0-9]{6}$/.test(t)) send({ code: t.toUpperCase() }); else send({ token: t });
  };
  const manual = (e: FormEvent) => { e.preventDefault(); if (code.length === 6) send({ code: code.toUpperCase() }); };
  const next = () => { setResult(null); setCode(""); setCamera(true); };

  if (result) {
    return result.ok ? (
      <div className="fixed inset-0 z-50 flex flex-col bg-emerald-600 text-white rf-in" data-testid="screen-boarded">
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <CheckCircle2 size={96} strokeWidth={2.5} />
          <p className="mt-4 font-display text-6xl font-extrabold tracking-tight">BOARDED</p>
          <p className="mt-6 font-display text-3xl font-bold" data-testid="text-passenger-name">{result.r.passengerName}</p>
          <p className="mt-1 text-lg text-emerald-50">{result.r.routeName}{result.r.vehicleCode ? ` · ${result.r.vehicleCode}` : ""}</p>
          <div className="mt-8 grid w-full max-w-sm grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-xs font-bold uppercase">Deducted</p><p className="font-display text-4xl font-extrabold tnum" data-testid="text-deducted">{result.r.paidAtStand ? "Stand" : result.r.ticketsDeducted}</p></div>
            <div className="rounded-2xl bg-white/15 p-4"><p className="text-xs font-bold uppercase">Balance left</p><p className="font-display text-4xl font-extrabold tnum" data-testid="text-remaining">{result.r.remainingBalance ?? "—"}</p></div>
          </div>
          <p className="mt-4 font-mono text-sm opacity-80">{result.r.boardCode} · {fmtTime(result.r.boardedAt)}</p>
        </div>
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><button className="rf-btn w-full min-h-[64px] bg-white text-xl text-emerald-700" onClick={next} data-testid="button-scan-next">Scan next passenger</button></div>
      </div>
    ) : (
      <div className="fixed inset-0 z-50 flex flex-col bg-red-600 text-white rf-in" data-testid="screen-rejected">
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <XCircle size={96} strokeWidth={2.5} />
          <p className="mt-4 font-display text-6xl font-extrabold tracking-tight">REJECTED</p>
          <p className="mt-6 max-w-sm rounded-2xl bg-white/15 p-5 text-xl font-semibold" data-testid="text-reject-reason">{result.reason}</p>
          <p className="mt-4 text-sm text-red-100">Do not let this passenger board. Send them to the dispatcher if unsure.</p>
        </div>
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><button className="rf-btn w-full min-h-[64px] bg-white text-xl text-red-700" onClick={next} data-testid="button-scan-next">Scan next passenger</button></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Boarding scanner" sub="Scan the passenger's pass or type their 6-character code." />
      <div className="rf-card mb-4 p-4">
        <p className="rf-label">Route check (optional, catches wrong-route passes)</p>
        <RoutePicker stopId={stopId} setStopId={setStopId} routeId={routeId} setRouteId={setRouteId} allowAny />
      </div>
      <div className="rf-card mb-4 p-4">
        {camera ? (
          <>
            <QrScanner onResult={onScan} id="board-reader" />
            <button className="mt-3 rf-btn rf-btn-ghost w-full" onClick={() => setCamera(false)} data-testid="button-stop-camera">Stop camera</button>
          </>
        ) : (
          <button className="rf-btn rf-btn-primary w-full min-h-[64px] text-lg" onClick={() => setCamera(true)} disabled={board.isPending} data-testid="button-start-camera"><Camera size={22} /> {board.isPending ? "Verifying..." : "Scan boarding pass"}</button>
        )}
      </div>
      <form onSubmit={manual} className="rf-card p-4">
        <label className="rf-label" htmlFor="code">Board code</label>
        <input id="code" maxLength={6} autoCapitalize="characters" autoComplete="off" spellCheck={false}
          className="rf-input h-20 text-center font-mono text-4xl font-extrabold uppercase tracking-[0.4em]" value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())} placeholder="------" data-testid="input-board-code" />
        <button className="mt-3 rf-btn rf-btn-primary w-full min-h-[56px]" disabled={code.length !== 6 || board.isPending} data-testid="button-verify-code"><ScanLine size={20} /> Verify code</button>
      </form>
    </div>
  );
}
