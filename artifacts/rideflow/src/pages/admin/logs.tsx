import { useEffect, useState } from "react";
import { useAdminListPayments, getAdminListPaymentsQueryKey, useAdminListAudit, getAdminListAuditQueryKey } from "@workspace/api-client-react";
import { Search } from "lucide-react";
import { PageTitle } from "@/components/shells";
import { DataTable } from "@/components/admin-kit";
import { PaymentBadge } from "@/components/status-badge";
import { fmtDateTime, ngn } from "@/lib/format";

function useDebounced(v: string, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative flex-1 min-w-[220px]">
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="rf-input pl-10" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-testid="input-search" />
    </div>
  );
}

export function PaymentsPage() {
  const [s, setS] = useState(""); const [status, setStatus] = useState("");
  const search = useDebounced(s);
  const params = { ...(search ? { search } : {}), ...(status ? { status } : {}) };
  const q = useAdminListPayments(params, { query: { queryKey: getAdminListPaymentsQueryKey(params) } });
  return (
    <div>
      <PageTitle title="Payments" sub="NOVAC ticket purchases, newest first." />
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox value={s} onChange={setS} placeholder="Search reference, name or email" />
        <select className="rf-input w-auto min-w-[160px]" value={status} onChange={(e) => setStatus(e.target.value)} data-testid="select-status">
          <option value="">All statuses</option><option value="PENDING">Pending</option><option value="SUCCESS">Success</option><option value="FAILED">Failed</option><option value="ABANDONED">Abandoned</option>
        </select>
      </div>
      <DataTable loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={!q.data?.length} head={["Reference", "Student", "Tickets", "Amount", "Status", "Verified"]}>
        {q.data?.map((p) => (
          <tr key={p.id} data-testid={`row-payment-${p.id}`}>
            <td className="px-4 py-3 font-mono text-xs">{p.reference}</td>
            <td className="px-4 py-3"><p className="font-semibold">{p.userName}</p><p className="text-xs text-slate-500">{p.userEmail}</p></td>
            <td className="px-4 py-3 tnum">{p.tickets}</td>
            <td className="px-4 py-3 font-semibold tnum">{ngn(p.amountNaira)}</td>
            <td className="px-4 py-3"><PaymentBadge status={p.status} /></td>
            <td className="px-4 py-3 text-xs text-slate-500">{fmtDateTime(p.verifiedAt)}</td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

export function AuditPage() {
  const [s, setS] = useState("");
  const search = useDebounced(s);
  const params = search ? { search } : undefined;
  const q = useAdminListAudit(params, { query: { queryKey: getAdminListAuditQueryKey(params) } });
  return (
    <div>
      <PageTitle title="Audit log" sub="Every staff override, with who and why." />
      <div className="mb-4 flex"><SearchBox value={s} onChange={setS} placeholder="Search action, actor, entity or reason" /></div>
      <DataTable loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} empty={!q.data?.length} head={["Time", "Actor", "Action", "Entity", "Reason"]}>
        {q.data?.map((a) => (
          <tr key={a.id} data-testid={`row-audit-${a.id}`}>
            <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">{fmtDateTime(a.createdAt)}</td>
            <td className="px-4 py-3"><p className="font-semibold">{a.actorName ?? "System"}</p>{a.actorEmail && <p className="text-xs text-slate-500">{a.actorEmail}</p>}</td>
            <td className="px-4 py-3"><span className="rounded-md bg-blue-50 px-2 py-1 font-mono text-[11px] font-bold text-[#1a56db]">{a.action}</span></td>
            <td className="px-4 py-3 text-xs"><span className="font-semibold">{a.entity}</span> <span className="font-mono text-slate-400">{a.entityId.slice(0, 10)}</span></td>
            <td className="px-4 py-3 text-slate-700">{a.reason ?? "—"}</td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
