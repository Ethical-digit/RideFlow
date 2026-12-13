import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { QueueEntryDetail } from "@workspace/api-client-react";
import { LogoMark } from "./brand";

export function useCountdown(target?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return null;
  return Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
}

export function mmss(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function BoardingPass({ entry }: { entry: QueueEntryDetail }) {
  const left = useCountdown(entry.callExpiresAt);
  const urgent = left != null && left <= 30;
  return (
    <div className="ticket rf-in shadow-[0_20px_40px_-20px_rgba(26,86,219,.45)] ring-1 ring-slate-200" data-testid="card-boarding-pass">
      <div className="bg-[#f59e0b] px-5 pb-5 pt-4 text-[#3b2304]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em]"><LogoMark size={20} /> Boarding pass</span>
          <span className="text-xs font-bold uppercase">{entry.mode}</span>
        </div>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider opacity-80">You've been called. Board within</p>
        <p className={`font-display text-6xl font-extrabold tnum leading-none ${urgent ? "" : ""} rf-pulse`} data-testid="text-countdown">{left == null ? "--:--" : mmss(left)}</p>
      </div>
      <div className="px-5 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Route</p>
        <p className="font-display text-xl font-extrabold text-slate-900" data-testid="text-pass-route">{entry.routeName}</p>
        <div className="mt-2 flex items-center gap-2 text-sm text-slate-700">
          <span className="font-semibold">{entry.fromStopName}</span>
          <span className="h-px flex-1 border-t-2 border-dotted border-slate-300" />
          <span className="font-semibold">{entry.toName}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-2"><p className="text-[10px] font-bold uppercase text-slate-500">Tickets</p><p className="font-display text-lg font-extrabold tnum" data-testid="text-pass-tickets">{entry.ticketsNeeded}</p></div>
          <div className="rounded-xl bg-slate-50 py-2"><p className="text-[10px] font-bold uppercase text-slate-500">Vehicle</p><p className="font-display text-lg font-extrabold">{entry.vehicleCode ?? "—"}</p></div>
          <div className="rounded-xl bg-slate-50 py-2"><p className="text-[10px] font-bold uppercase text-slate-500">Party</p><p className="font-display text-lg font-extrabold tnum">{entry.partySize}</p></div>
        </div>
      </div>
      <div className="relative my-5">
        <span className="ticket-notch l" style={{ ["--notch-y" as string]: "50%" }} />
        <span className="ticket-notch r" style={{ ["--notch-y" as string]: "50%" }} />
        <div className="mx-5 border-t-2 border-dashed border-slate-300" />
      </div>
      <div className="flex flex-col items-center px-5 pb-6">
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
          <QRCodeSVG value={entry.boardToken ?? entry.boardCode} size={208} level="M" data-testid="img-board-qr" />
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Board code</p>
        <p className="font-mono text-4xl font-extrabold tracking-[0.3em] text-slate-900" data-testid="text-board-code">{entry.boardCode}</p>
        <p className="mt-2 text-center text-xs text-slate-500">Show this screen to the conductor. Turn your brightness up in direct sun.</p>
      </div>
    </div>
  );
}
