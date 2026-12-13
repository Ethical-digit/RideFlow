import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useGetPaymentStatus, getGetPaymentStatusQueryKey, useMockCompletePayment, getGetWalletQueryKey, type MockPaymentInputOutcome } from "@workspace/api-client-react";
import { CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import { ErrorState } from "@/components/states";
import { MockBanner } from "@/components/mock-banner";
import { errMsg, ngn } from "@/lib/format";

function useRef_() { return new URLSearchParams(window.location.search).get("reference") ?? ""; }

export function PaymentReturnPage() {
  const reference = useRef_();
  const qc = useQueryClient();
  const q = useGetPaymentStatus(reference, {
    query: {
      enabled: !!reference,
      queryKey: getGetPaymentStatusQueryKey(reference),
      refetchInterval: (query) => (query.state.data?.payment.status === "PENDING" ? 3000 : false),
    },
  });
  const status = q.data?.payment.status;
  useEffect(() => { if (status === "SUCCESS") qc.invalidateQueries({ queryKey: getGetWalletQueryKey() }); }, [status, qc]);

  if (!reference) return <ErrorState message="This page needs a payment reference. Start a purchase from the Tickets tab." />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;

  const box = "rf-card p-8 text-center rf-in";
  if (q.isLoading || !q.data) return (
    <div className={box} data-testid="status-confirming"><Loader2 className="mx-auto animate-spin text-[#1a56db]" size={40} />
      <p className="mt-4 font-display text-xl font-bold">Confirming payment</p><p className="text-sm text-slate-600">Checking with NOVAC. Keep this page open.</p></div>
  );
  const p = q.data.payment;
  if (status === "SUCCESS") return (
    <div className="space-y-4">
      <div className={`${box} border-emerald-200`} data-testid="status-success">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-600 text-white"><CheckCircle2 size={34} /></div>
        <p className="mt-4 font-display text-5xl font-extrabold tnum text-emerald-700">+{p.tickets}</p>
        <p className="font-display text-lg font-bold">tickets added</p>
        <p className="mt-3 text-sm text-slate-600">New balance: <span className="font-bold tnum text-slate-900" data-testid="text-new-balance">{q.data.walletBalance}</span> &middot; Paid {ngn(p.amountNaira)}</p>
        <p className="mt-1 font-mono text-xs text-slate-400">{p.reference}</p>
      </div>
      <Link href="/queue" className="rf-btn rf-btn-primary w-full" data-testid="button-go-queue">Join a queue</Link>
      <Link href="/home" className="rf-btn rf-btn-ghost w-full" data-testid="button-go-home">Back home</Link>
    </div>
  );
  if (status === "FAILED" || status === "ABANDONED") return (
    <div className="space-y-4">
      <div className={box} data-testid="status-failed">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-600 text-white"><XCircle size={34} /></div>
        <p className="mt-4 font-display text-2xl font-extrabold">{status === "FAILED" ? "Payment failed" : "Payment abandoned"}</p>
        <p className="mt-1 text-sm text-slate-600">No tickets were added and you were not charged by RideFlow.</p>
      </div>
      <Link href="/tickets" className="rf-btn rf-btn-primary w-full" data-testid="button-try-again">Try again</Link>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className={box} data-testid="status-pending">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-700"><Clock size={34} /></div>
        <p className="mt-4 font-display text-2xl font-extrabold">Still pending</p>
        <p className="mt-1 text-sm text-slate-600">NOVAC hasn't confirmed yet. We check every few seconds.</p>
      </div>
      <button className="rf-btn rf-btn-primary w-full" onClick={() => q.refetch()} disabled={q.isFetching} data-testid="button-check-again">{q.isFetching ? "Checking..." : "Check again"}</button>
    </div>
  );
}

export function PaymentMockPage() {
  const reference = useRef_();
  const [, setLocation] = useLocation();
  const [err, setErr] = useState<string | null>(null);
  const mock = useMockCompletePayment();
  const go = (outcome: MockPaymentInputOutcome) => {
    setErr(null);
    mock.mutate({ data: { reference, outcome } }, {
      onSuccess: () => setLocation(`/payment/return?reference=${encodeURIComponent(reference)}`),
      onError: (e) => setErr(errMsg(e)),
    });
  };
  return (
    <div className="min-h-[100dvh] bg-background">
      <MockBanner />
      <div className="mx-auto max-w-sm px-5 py-10">
        <div className="rf-card overflow-hidden">
          <div className="bg-slate-900 px-5 py-4 text-white"><p className="text-xs font-bold uppercase tracking-widest text-red-400">Simulated checkout</p><p className="font-display text-xl font-bold">Mock payment gateway</p></div>
          <div className="space-y-3 p-5">
            <p className="text-sm text-slate-600">This screen replaces NOVAC in demo mode. No money moves.</p>
            <p className="rounded-lg bg-slate-50 p-2 font-mono text-xs break-all" data-testid="text-reference">{reference || "No reference"}</p>
            {err && <p className="text-sm font-medium text-red-700" data-testid="text-error">{err}</p>}
            <button className="rf-btn w-full bg-emerald-600 text-white" disabled={!reference || mock.isPending} onClick={() => go("successful")} data-testid="button-simulate-success">Simulate success</button>
            <button className="rf-btn rf-btn-danger w-full" disabled={!reference || mock.isPending} onClick={() => go("failed")} data-testid="button-simulate-failed">Simulate failed</button>
            <button className="rf-btn rf-btn-outline w-full" disabled={!reference || mock.isPending} onClick={() => go("abandoned")} data-testid="button-abandon">Abandon</button>
          </div>
        </div>
      </div>
    </div>
  );
}
