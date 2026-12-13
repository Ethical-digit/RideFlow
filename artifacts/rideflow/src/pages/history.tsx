import { useState } from "react";
import { Link } from "wouter";
import { useGetWallet, getGetWalletQueryKey, useGetQueueHistory, getGetQueueHistoryQueryKey } from "@workspace/api-client-react";
import { Receipt, Bus, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { PaymentBadge, QueueBadge } from "@/components/status-badge";
import { PageSkeleton, ErrorState, EmptyState } from "@/components/states";
import { errMsg, fmtDateTime, ngn } from "@/lib/format";

type Tab = "ledger" | "payments" | "trips";

export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>("ledger");
  const wallet = useGetWallet({ query: { queryKey: getGetWalletQueryKey() } });
  const trips = useGetQueueHistory({ query: { queryKey: getGetQueueHistoryQueryKey() } });

  const tabs: [Tab, string][] = [["ledger", "Tickets"], ["payments", "Payments"], ["trips", "Trips"]];
  return (
    <div className="space-y-4 pb-4">
      <h1 className="font-display text-2xl font-extrabold text-slate-900">History</h1>
      <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`tab-history-${k}`}
            className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${tab === k ? "bg-white text-[#1a56db] shadow-sm" : "text-slate-600"}`}>{l}</button>
        ))}
      </div>

      {tab !== "trips" && (wallet.isLoading ? <PageSkeleton /> : wallet.isError ? <ErrorState message={errMsg(wallet.error)} onRetry={() => wallet.refetch()} /> : null)}

      {tab === "ledger" && wallet.data && (!wallet.data.ledger.length ? (
        <EmptyState icon={<Receipt size={26} />} title="No ticket activity yet" body="Purchases and boardings will appear here." action={<Link href="/tickets" className="rf-btn rf-btn-primary" data-testid="button-empty-buy">Buy tickets</Link>} />
      ) : (
        <ul className="rf-card divide-y divide-slate-100">
          {wallet.data.ledger.map((l) => (
            <li key={l.id} className="flex items-center gap-3 p-4" data-testid={`row-ledger-${l.id}`}>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${l.delta > 0 ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-[#1a56db]"}`}>{l.delta > 0 ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
              <div className="flex-1"><p className="font-semibold text-slate-900">{l.reason === "PURCHASE" ? "Purchase" : l.reason === "BOARDING" ? "Boarding" : "Adjustment"}</p><p className="text-xs text-slate-500">{fmtDateTime(l.createdAt)}</p></div>
              <span className={`font-display text-xl font-extrabold tnum ${l.delta > 0 ? "text-emerald-700" : "text-slate-900"}`}>{l.delta > 0 ? "+" : ""}{l.delta}</span>
            </li>
          ))}
        </ul>
      ))}

      {tab === "payments" && wallet.data && (!wallet.data.payments.length ? (
        <EmptyState icon={<Receipt size={26} />} title="No payments yet" body="NOVAC payments for ticket top-ups show up here." action={<Link href="/tickets" className="rf-btn rf-btn-primary" data-testid="button-empty-pay">Top up</Link>} />
      ) : (
        <ul className="rf-card divide-y divide-slate-100">
          {wallet.data.payments.map((p) => (
            <li key={p.id} className="p-4" data-testid={`row-payment-${p.id}`}>
              <div className="flex items-center justify-between"><span className="font-display text-lg font-bold tnum">{ngn(p.amountNaira)}</span><PaymentBadge status={p.status} /></div>
              <p className="text-sm text-slate-600">{p.tickets} tickets &middot; {fmtDateTime(p.createdAt)}</p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{p.reference}</p>
              {p.status === "PENDING" && <Link href={`/payment/return?reference=${encodeURIComponent(p.reference)}`} className="mt-1 inline-block text-sm font-semibold text-[#1a56db]" data-testid={`link-check-${p.id}`}>Check status</Link>}
            </li>
          ))}
        </ul>
      ))}

      {tab === "trips" && (trips.isLoading ? <PageSkeleton /> : trips.isError ? <ErrorState message={errMsg(trips.error)} onRetry={() => trips.refetch()} /> : !trips.data?.length ? (
        <EmptyState icon={<Bus size={26} />} title="No trips yet" body="Your queue trips will be listed here after your first ride." action={<Link href="/queue" className="rf-btn rf-btn-primary" data-testid="button-empty-queue">Join a queue</Link>} />
      ) : (
        <ul className="space-y-2">
          {trips.data.map((t) => (
            <li key={t.id} className="rf-card p-4" data-testid={`row-trip-${t.id}`}>
              <div className="flex items-center justify-between gap-2"><p className="font-display font-bold text-slate-900">{t.routeName}</p><QueueBadge status={t.status} /></div>
              <p className="text-sm text-slate-600">{t.fromStopName} to {t.toName}</p>
              <p className="mt-1 text-xs text-slate-500">{fmtDateTime(t.joinedAt)}{t.boardedAt ? ` · boarded ${fmtDateTime(t.boardedAt)}` : ""}{t.vehicleCode ? ` · ${t.vehicleCode}` : ""}</p>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
