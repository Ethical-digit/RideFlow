import { useState } from "react";
import { useInitiatePayment, useGetConfig, getGetConfigQueryKey, useGetWallet, getGetWalletQueryKey } from "@workspace/api-client-react";
import { Minus, Plus, Lock } from "lucide-react";
import { Skel } from "@/components/states";
import { errMsg, ngn } from "@/lib/format";

const QUICK = [1, 2, 3, 5, 10];

export default function TicketsPage() {
  const cfg = useGetConfig({ query: { queryKey: getGetConfigQueryKey() } });
  const wallet = useGetWallet({ query: { queryKey: getGetWalletQueryKey() } });
  const [n, setN] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const pay = useInitiatePayment();
  const max = Math.min(20, cfg.data?.maxTicketsPerPurchase ?? 20);
  const price = cfg.data?.ticketPriceNaira ?? wallet.data?.ticketPriceNaira ?? 0;
  const clamp = (v: number) => Math.max(1, Math.min(max, v));

  const go = () => {
    setError(null);
    pay.mutate({ data: { tickets: n } }, {
      onSuccess: (res) => { window.location.href = res.paymentRedirectUrl; },
      onError: (e) => setError(errMsg(e, "Could not start payment.")),
    });
  };

  return (
    <div className="space-y-5 pb-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Buy tickets</h1>
        <p className="text-sm text-slate-600">Current balance: <span className="font-bold tnum" data-testid="text-balance">{wallet.data?.balance ?? "—"}</span> tickets</p>
      </div>
      {cfg.isLoading ? <Skel className="h-72 w-full" /> : (
        <div className="rf-card p-5 rf-in">
          <p className="rf-label text-center">How many tickets?</p>
          <div className="mt-2 flex items-center justify-between">
            <button className="grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-700 active:scale-95 transition-transform" onClick={() => setN(clamp(n - 1))} disabled={n <= 1} aria-label="Decrease" data-testid="button-decrease"><Minus size={26} /></button>
            <span className="font-display text-7xl font-extrabold tnum text-slate-900" data-testid="text-ticket-count">{n}</span>
            <button className="grid h-16 w-16 place-items-center rounded-2xl bg-[#1a56db] text-white active:scale-95 transition-transform" onClick={() => setN(clamp(n + 1))} disabled={n >= max} aria-label="Increase" data-testid="button-increase"><Plus size={26} /></button>
          </div>
          <div className="mt-5 grid grid-cols-5 gap-2">
            {QUICK.filter((q) => q <= max).map((q) => (
              <button key={q} onClick={() => setN(q)} data-testid={`button-quick-${q}`}
                className={`min-h-[48px] rounded-xl font-display text-lg font-bold tnum transition-colors ${n === q ? "bg-[#1a56db] text-white" : "bg-slate-100 text-slate-700"}`}>{q}</button>
            ))}
          </div>
          <div className="mt-6 flex items-end justify-between border-t border-dashed border-slate-200 pt-4">
            <div><p className="text-xs text-slate-500">{n} x {ngn(price)}</p><p className="text-sm font-semibold text-slate-700">Total</p></div>
            <p className="font-display text-4xl font-extrabold tnum text-slate-900" data-testid="text-total">{ngn(n * price)}</p>
          </div>
        </div>
      )}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="text-error">{error}</div>}
      <button className="rf-btn rf-btn-primary w-full text-lg min-h-[56px]" disabled={pay.isPending || !price} onClick={go} data-testid="button-pay-novac">
        {pay.isPending ? "Opening checkout..." : `Pay ${ngn(n * price)} with NOVAC`}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500"><Lock size={12} /> You pay on NOVAC secure checkout</p>
    </div>
  );
}
