import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdminGetSettings, getAdminGetSettingsQueryKey, useAdminUpdateSettings, getGetConfigQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { PageTitle } from "@/components/shells";
import { Field } from "@/components/admin-kit";
import { PageSkeleton, ErrorState } from "@/components/states";
import { errMsg } from "@/lib/format";

const NUM: [string, string, string][] = [
  ["callWindowSeconds", "Call window (seconds)", "10 to 3600"],
  ["defaultBusSeats", "Default bus seats", "1 to 120"],
  ["defaultTricycleSeats", "Default tricycle seats", "1 to 20"],
  ["tricycleFleetCount", "Tricycle fleet count", "0 to 500"],
  ["maxTicketsPerPurchase", "Max tickets per purchase", "1 to 100"],
];

export default function SettingsPage() {
  const q = useAdminGetSettings({ query: { queryKey: getAdminGetSettingsQueryKey() } });
  const save = useAdminUpdateSettings();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [f, setF] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const loaded = !!q.data;
  useEffect(() => {
    if (q.data) {
      const d = q.data;
      setF({ operatorName: d.operatorName, priceNaira: String(d.ticketPriceKobo / 100), callWindowSeconds: String(d.callWindowSeconds), defaultBusSeats: String(d.defaultBusSeats), defaultTricycleSeats: String(d.defaultTricycleSeats), tricycleFleetCount: String(d.tricycleFleetCount), maxTicketsPerPurchase: String(d.maxTicketsPerPurchase) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    const price = Number(f.priceNaira);
    if (!price || price < 1) return setErr("Ticket price must be at least ₦1.");
    save.mutate({ data: {
      operatorName: f.operatorName.trim(), ticketPriceKobo: Math.round(price * 100),
      callWindowSeconds: Number(f.callWindowSeconds), defaultBusSeats: Number(f.defaultBusSeats), defaultTricycleSeats: Number(f.defaultTricycleSeats),
      tricycleFleetCount: Number(f.tricycleFleetCount), maxTicketsPerPurchase: Number(f.maxTicketsPerPurchase),
    } }, {
      onSuccess: () => { toast({ title: "Settings saved" }); qc.invalidateQueries({ queryKey: getAdminGetSettingsQueryKey() }); qc.invalidateQueries({ queryKey: getGetConfigQueryKey() }); },
      onError: (x) => setErr(errMsg(x)),
    });
  };

  if (q.isLoading) return <PageSkeleton />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  return (
    <div className="max-w-2xl">
      <PageTitle title="Operator settings" sub="Changes apply to new purchases and calls." />
      <form onSubmit={submit} className="rf-card space-y-4 p-5">
        <Field label="Operator name"><input className="rf-input" value={f.operatorName ?? ""} onChange={(e) => setF({ ...f, operatorName: e.target.value })} data-testid="input-operator-name" /></Field>
        <Field label="Ticket price (Naira)">
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-500">₦</span>
            <input type="number" min={1} step="0.01" className="rf-input pl-9 font-display text-xl font-bold tnum" value={f.priceNaira ?? ""} onChange={(e) => setF({ ...f, priceNaira: e.target.value })} data-testid="input-ticket-price" /></div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {NUM.map(([k, l, h]) => (
            <Field key={k} label={l}><input type="number" className="rf-input tnum" value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} data-testid={`input-${k}`} /><p className="mt-1 text-xs text-slate-400">{h}</p></Field>
          ))}
        </div>
        {err && <p className="text-sm font-medium text-red-700" data-testid="text-error">{err}</p>}
        <button className="rf-btn rf-btn-primary w-full sm:w-auto" disabled={save.isPending} data-testid="button-save-settings">{save.isPending ? "Saving..." : "Save settings"}</button>
      </form>
    </div>
  );
}
