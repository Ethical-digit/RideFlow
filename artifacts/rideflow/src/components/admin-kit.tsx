import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { Skel, ErrorState, EmptyState } from "./states";
import { Inbox } from "lucide-react";

export function DataTable({ loading, error, onRetry, empty, head, children }: { loading: boolean; error: unknown; onRetry: () => void; empty: boolean; head: string[]; children: ReactNode }) {
  if (loading) return <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skel key={i} className="h-12" />)}</div>;
  if (error) return <ErrorState message="The server didn't respond as expected. Check your connection." onRetry={onRetry} />;
  if (empty) return <EmptyState icon={<Inbox size={26} />} title="Nothing here yet" body="Records you add or that match your filters will show here." />;
  return (
    <div className="rf-card overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50"><tr>{head.map((h) => <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export function ActiveToggle({ checked, onChange, id }: { checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} data-testid={`switch-active-${id}`} />
      <span className={`text-xs font-bold ${checked ? "text-emerald-700" : "text-slate-400"}`}>{checked ? "Active" : "Off"}</span>
    </span>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><span className="rf-label">{label}</span>{children}</div>;
}
