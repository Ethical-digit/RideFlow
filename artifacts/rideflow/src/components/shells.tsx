import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMe, getGetMeQueryKey, useLogout, type User } from "@workspace/api-client-react";
import { Home, Ticket, ListOrdered, History, LogOut } from "lucide-react";
import { Logo } from "./brand";
import { MockBanner } from "./mock-banner";
import { Skel } from "./states";
import { roleHome } from "@/lib/format";

export function useMe() {
  return useGetMe({ query: { retry: false, staleTime: 30_000, queryKey: getGetMeQueryKey() } });
}

function useSignOut() {
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const logout = useLogout();
  return {
    pending: logout.isPending,
    run: () =>
      logout.mutate(undefined, {
        onSettled: () => {
          qc.setQueryData(getGetMeQueryKey(), undefined);
          qc.clear();
          setLocation("/login");
        },
      }),
  };
}

function Boot() {
  return (
    <div className="mx-auto max-w-md space-y-4 p-5 pt-16">
      <Skel className="h-8 w-40" />
      <Skel className="h-44 w-full rounded-2xl" />
      <Skel className="h-14 w-full" />
    </div>
  );
}

export function Guard({ roles, children }: { roles: string[]; children: (user: User) => ReactNode }) {
  const { data: user, isLoading, isError } = useMe();
  const [, setLocation] = useLocation();
  const allowed = !!user && roles.includes(user.role);
  useEffect(() => {
    if (isLoading) return;
    if (isError || !user) setLocation("/login");
    else if (!roles.includes(user.role)) setLocation(roleHome(user.role));
  }, [isLoading, isError, user, roles, setLocation]);
  if (isLoading || !allowed) return <Boot />;
  return <>{children(user)}</>;
}

const STUDENT_TABS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/tickets", label: "Tickets", icon: Ticket },
  { href: "/queue", label: "Queue", icon: ListOrdered },
  { href: "/history", label: "History", icon: History },
];

export function StudentShell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const signOut = useSignOut();
  return (
    <Guard roles={["STUDENT"]}>
      {(user) => (
        <div className="min-h-[100dvh] bg-background pb-24">
          <MockBanner />
          <header className="mx-auto flex max-w-md items-center justify-between px-5 pt-4 pb-2">
            <Logo />
            <button onClick={signOut.run} className="grid h-11 w-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label="Sign out" data-testid="button-signout">
              <LogOut size={19} />
            </button>
          </header>
          <main className="mx-auto max-w-md px-5 pt-2" data-user={user.id}>{children}</main>
          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
            <div className="mx-auto grid max-w-md grid-cols-4">
              {STUDENT_TABS.map((t) => {
                const active = loc === t.href || (t.href === "/tickets" && loc.startsWith("/payment"));
                const I = t.icon;
                return (
                  <Link key={t.href} href={t.href} data-testid={`tab-${t.label.toLowerCase()}`}
                    className={`relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${active ? "text-[#1a56db]" : "text-slate-500"}`}>
                    {active && <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-[#1a56db]" />}
                    <I size={22} strokeWidth={active ? 2.5 : 2} />
                    {t.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </Guard>
  );
}

const STAFF_TABS = [
  { href: "/staff/dispatch", label: "Dispatch", roles: ["DISPATCHER", "ADMIN"] },
  { href: "/staff/scan", label: "Scan", roles: ["CONDUCTOR", "DISPATCHER", "ADMIN"] },
];
const ADMIN_TABS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/stops", label: "Stops" },
  { href: "/admin/routes", label: "Routes" },
  { href: "/admin/vehicles", label: "Vehicles" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/audit", label: "Audit" },
];

export function ConsoleShell({ roles, children }: { roles: string[]; children: ReactNode }) {
  const [loc] = useLocation();
  const signOut = useSignOut();
  return (
    <Guard roles={roles}>
      {(user) => {
        const tabs = [
          ...STAFF_TABS.filter((t) => t.roles.includes(user.role)),
          ...(user.role === "ADMIN" ? ADMIN_TABS : []),
        ];
        return (
          <div className="min-h-[100dvh] bg-background">
            <MockBanner />
            <header className="sticky top-0 z-30 bg-[#0f2f7a] text-white no-print">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
                <Logo light />
                <div className="flex items-center gap-2">
                  <span className="hidden rounded-full bg-white/10 px-3 py-1 text-xs font-semibold sm:inline" data-testid="text-user-name">{user.name}</span>
                  <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3b2304]" data-testid="text-role">{user.role}</span>
                  <button onClick={signOut.run} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold hover:bg-white/10" data-testid="button-signout">
                    <LogOut size={16} /> <span className="hidden sm:inline">Sign out</span>
                  </button>
                </div>
              </div>
              <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3">
                {tabs.map((t) => {
                  const active = loc === t.href;
                  return (
                    <Link key={t.href} href={t.href} data-testid={`tab-${t.label.toLowerCase()}`}
                      className={`whitespace-nowrap border-b-[3px] px-3 py-3 text-sm font-semibold transition-colors ${active ? "border-amber-400 text-white" : "border-transparent text-blue-200 hover:text-white"}`}>
                      {t.label}
                    </Link>
                  );
                })}
              </nav>
            </header>
            <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
          </div>
        );
      }}
    </Guard>
  );
}

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
