import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useCheckinQueue, getGetMyQueueQueryKey } from "@workspace/api-client-react";
import { MapPin } from "lucide-react";
import { getGeo } from "./queue";
import { errMsg } from "@/lib/format";

export default function CheckinPage() {
  const sp = new URLSearchParams(window.location.search);
  const stop = sp.get("stop") ?? "";
  const t = sp.get("t") ?? "";
  const [err, setErr] = useState<string | null>(null);
  const checkin = useCheckinQueue();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();

  const go = async () => {
    setErr(null);
    const geo = await getGeo();
    checkin.mutate({ data: { stopCode: stop, token: t, lat: geo.lat, lng: geo.lng } }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getGetMyQueueQueryKey() }); setLocation("/queue"); },
      onError: (e) => setErr(errMsg(e, "Check-in failed. Scan the stop QR again.")),
    });
  };

  if (!stop || !t) return (
    <div className="rf-card p-6 text-center">
      <p className="font-display text-lg font-bold">This check-in link is incomplete</p>
      <p className="mt-1 text-sm text-slate-600">Scan the QR code posted at the stop again.</p>
      <Link href="/queue" className="mt-4 rf-btn rf-btn-primary w-full" data-testid="button-go-queue">Go to my queue</Link>
    </div>
  );

  return (
    <div className="space-y-4 pb-4">
      <div className="rf-card p-6 text-center rf-in">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-[#1a56db]"><MapPin size={30} /></div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">You're at stop</p>
        <p className="font-mono text-4xl font-extrabold tracking-widest text-slate-900" data-testid="text-stop-code">{stop}</p>
        <p className="mt-3 text-sm text-slate-600">Checking in sets your place in line. We may ask for your location once to confirm you're at the stop; it's optional.</p>
      </div>
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="text-error">{err}</div>}
      <button className="rf-btn rf-btn-primary w-full min-h-[56px] text-lg" onClick={go} disabled={checkin.isPending} data-testid="button-confirm-checkin">
        {checkin.isPending ? "Checking in..." : "Check me in"}
      </button>
      <Link href="/queue" className="rf-btn rf-btn-ghost w-full" data-testid="button-cancel">Not now</Link>
    </div>
  );
}
