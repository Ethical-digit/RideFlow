import type { QueueStatus, PaymentStatus } from "@workspace/api-client-react";

const Q: Record<string, { label: string; cls: string }> = {
  WAITING_REMOTE: { label: "Waiting (remote)", cls: "bg-slate-200 text-slate-700" },
  PRESENT: { label: "Present", cls: "bg-[#1a56db] text-white" },
  CALLED: { label: "Called", cls: "bg-[#f59e0b] text-[#3b2304]" },
  BOARDED: { label: "Boarded", cls: "bg-emerald-600 text-white" },
  MISSED: { label: "Missed", cls: "bg-red-600 text-white" },
  CANCELLED: { label: "Cancelled", cls: "bg-slate-100 text-slate-400 line-through decoration-1" },
};

const P: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  SUCCESS: "bg-emerald-100 text-emerald-800",
  FAILED: "bg-red-100 text-red-700",
  ABANDONED: "bg-slate-100 text-slate-500",
};

export function QueueBadge({ status, big = false }: { status: QueueStatus | string; big?: boolean }) {
  const s = Q[status] ?? { label: status, cls: "bg-slate-200 text-slate-700" };
  return (
    <span data-testid={`status-queue-${status}`} className={`inline-flex items-center gap-1.5 rounded-full font-bold uppercase tracking-wide ${big ? "px-4 py-2 text-sm" : "px-2.5 py-1 text-[11px]"} ${s.cls} ${status === "CALLED" && big ? "rf-pulse" : ""}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {s.label}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus | string }) {
  return (
    <span data-testid={`status-payment-${status}`} className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${P[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

export function DemoTag({ label = "Sample data" }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500" data-testid="text-demo-data">
      {label}
    </span>
  );
}
