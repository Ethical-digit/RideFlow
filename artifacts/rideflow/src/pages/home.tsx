import { Link } from "wouter";
import { useGetWallet, getGetWalletQueryKey, useGetMyQueue, getGetMyQueueQueryKey, useGetConfig, getGetConfigQueryKey, type User } from "@workspace/api-client-react";
import { Plus, ArrowRight, ListOrdered } from "lucide-react";
import { QueueBadge, DemoTag } from "@/components/status-badge";
import { Skel, ErrorState } from "@/components/states";
import { errMsg, ngn, etaText } from "@/lib/format";

export default function HomePage({ user }: { user: User }) {
  const wallet = useGetWallet({ query: { queryKey: getGetWalletQueryKey() } });
  const q = useGetMyQueue({ query: { queryKey: getGetMyQueueQueryKey(), refetchInterval: 15000 } });
  const cfg = useGetConfig({ query: { queryKey: getGetConfigQueryKey() } });
  const entry = q.data?.entry;
  const active = entry && ["WAITING_REMOTE", "PRESENT", "CALLED"].includes(entry.status);
  const first = user.name.split(" ")[0];

  return (
    <div className="space-y-5 pb-4">
      <p className="text-slate-600">Good to see you, <span className="font-semibold text-slate-900">{first}</span></p>

      {wallet.isLoading ? <Skel className="h-48 w-full rounded-[20px]" /> : wallet.isError ? (
        <ErrorState message={errMsg(wallet.error)} onRetry={() => wallet.refetch()} />
      ) : (
        <div className="relative overflow-hidden rounded-[20px] bg-[#1a56db] p-6 text-white shadow-[0_18px_40px_-18px_#1a56db] rf-in" data-testid="card-balance">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full border-[18px] border-white/10" />
          <div className="absolute right-6 bottom-6 h-16 w-16 rounded-full bg-amber-400/90" />
          <p className="relative text-xs font-bold uppercase tracking-[0.18em] text-blue-100">Ticket balance</p>
          <p className="relative mt-1 font-display text-7xl font-extrabold leading-none tnum" data-testid="text-balance">{wallet.data?.balance ?? 0}</p>
          <p className="relative mt-2 text-sm text-blue-100">{ngn(wallet.data?.ticketPriceNaira ?? 0)} per ticket</p>
          <Link href="/tickets" className="relative mt-5 rf-btn w-full bg-white text-[#1a56db] hover:bg-blue-50" data-testid="button-buy-tickets"><Plus size={18} /> Buy tickets</Link>
        </div>
      )}

      {q.isLoading ? <Skel className="h-28 w-full" /> : active && entry ? (
        <Link href="/queue" className={`block rf-card p-5 rf-in ${entry.status === "CALLED" ? "ring-2 ring-amber-400" : ""}`} data-testid="card-queue-preview">
          <div className="flex items-center justify-between">
            <QueueBadge status={entry.status} />
            <ArrowRight size={18} className="text-slate-400" />
          </div>
          <p className="mt-3 font-display text-lg font-bold text-slate-900">{entry.routeName}</p>
          <div className="mt-2 flex items-end gap-6">
            {q.data?.position != null && (
              <div><p className="text-[11px] font-bold uppercase text-slate-500">Position</p><p className="font-display text-3xl font-extrabold tnum">#{q.data.position}</p></div>
            )}
            <div><p className="text-[11px] font-bold uppercase text-slate-500">Wait</p><p className="font-semibold text-slate-800">{etaText(q.data?.eta)}</p></div>
          </div>
          {entry.status === "CALLED" && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">Open your boarding pass now</p>}
        </Link>
      ) : (
        <div className="rf-card p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-600"><ListOrdered size={22} /></span>
            <div><p className="font-display font-bold text-slate-900">Not in a queue</p><p className="text-sm text-slate-600">Check wait times before you head out.</p></div>
          </div>
          <Link href="/queue" className="mt-4 rf-btn rf-btn-primary w-full" data-testid="button-join-queue">Join a queue</Link>
        </div>
      )}

      {cfg.data?.sampleDataNotice && (
        <div className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs text-slate-600" data-testid="text-sample-notice">
          <DemoTag /> <span>Routes, stops and queue numbers shown are sample data for demonstration. Not an official OAU or operator service.</span>
        </div>
      )}
    </div>
  );
}
