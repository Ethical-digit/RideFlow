import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export function Skel({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" data-testid="loading-skeleton">
      <Skel className="h-40 w-full rounded-2xl" />
      <Skel className="h-6 w-1/2" />
      <Skel className="h-20 w-full" />
      <Skel className="h-20 w-full" />
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rf-card p-6 text-center rf-in" data-testid="error-state">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-600"><AlertTriangle size={22} /></div>
      <p className="font-display font-bold text-slate-900">We couldn't load this</p>
      <p className="mt-1 text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button className="rf-btn rf-btn-ghost mt-4" onClick={onRetry} data-testid="button-retry"><RefreshCw size={16} /> Try again</button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rf-card p-8 text-center rf-in" data-testid="empty-state">
      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-[#1a56db]">{icon}</div>
      <p className="font-display text-lg font-bold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-slate-600">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
