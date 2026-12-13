import { useGetAdminStats, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { PageTitle } from "@/components/shells";
import { DemoTag } from "@/components/status-badge";
import { ErrorState, Skel } from "@/components/states";
import { errMsg, ngn } from "@/lib/format";

export default function DashboardPage() {
  const q = useGetAdminStats({ query: { queryKey: getGetAdminStatsQueryKey(), refetchInterval: 15000 } });
  const exportUrl = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/admin/export.csv`;
  return (
    <div>
      <PageTitle title="Operations dashboard" sub="Today, Africa/Lagos time." right={<a href={exportUrl} download className="rf-btn rf-btn-outline" data-testid="button-export-csv"><Download size={18} /> Export boardings CSV</a>} />
      {q.isLoading ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skel key={i} className="h-24" />)}</div> :
        q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : q.data && (() => {
          const s = q.data;
          const kpis: [string, string | number, string][] = [
            ["Waiting now", s.waitingNow, "text-slate-700"], ["Present now", s.presentNow, "text-[#1a56db]"], ["Called now", s.calledNow, "text-amber-600"],
            ["Boarded today", s.boardedToday, "text-emerald-700"], ["Tickets sold today", s.ticketsSoldToday, "text-slate-900"],
            ["Revenue today", ngn(s.revenueTodayNaira), "text-slate-900"], ["Avg wait", s.avgWaitMinutes == null ? "—" : `${s.avgWaitMinutes.toFixed(1)} min`, "text-slate-900"],
          ];
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {kpis.map(([l, v, c], i) => (
                  <div key={l} className={`rf-card p-4 rf-in ${i === 5 ? "md:col-span-2 bg-[#1a56db] text-white border-none" : ""}`} style={{ animationDelay: `${i * 30}ms` }}>
                    <p className={`text-[11px] font-bold uppercase tracking-wider ${i === 5 ? "text-blue-100" : "text-slate-500"}`}>{l}</p>
                    <p className={`mt-1 font-display text-3xl font-extrabold tnum ${i === 5 ? "text-white" : c}`} data-testid={`kpi-${l.replace(/ /g, "-").toLowerCase()}`}>{v}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-5 lg:grid-cols-5">
                <div className="rf-card p-4 lg:col-span-3">
                  <h2 className="mb-3 font-display font-bold">Boardings per hour</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={s.boardingsPerHour}>
                        <CartesianGrid vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="hour" tickLine={false} axisLine={false} fontSize={11} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} width={28} />
                        <Tooltip cursor={{ fill: "#eff6ff" }} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                        <Bar dataKey="count" fill="#1a56db" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rf-card overflow-hidden lg:col-span-2">
                  <h2 className="px-4 pt-4 font-display font-bold">Live queue per route</h2>
                  <div className="overflow-x-auto">
                    <table className="mt-2 w-full text-sm">
                      <thead><tr className="text-left text-[11px] uppercase text-slate-500"><th className="px-4 py-2">Route</th><th className="px-2">Wait</th><th className="px-2">Pres</th><th className="px-2">Call</th><th className="px-2">Brd</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {s.routeQueues.map((r) => (
                          <tr key={r.routeId} data-testid={`row-route-queue-${r.routeId}`}>
                            <td className="px-4 py-2"><p className="font-semibold">{r.routeName}</p><p className="text-xs text-slate-500">{r.fromStopName} · {r.mode}</p></td>
                            <td className="px-2 tnum">{r.waitingRemote}</td><td className="px-2 tnum font-bold text-[#1a56db]">{r.present}</td><td className="px-2 tnum text-amber-600">{r.called}</td><td className="px-2 tnum text-emerald-700">{r.boardedToday}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              {s.isDemoData && <p className="flex items-center gap-2 text-xs text-slate-500"><DemoTag label="Demo data" /> Figures include seeded demo activity. Not official operator statistics.</p>}
            </div>
          );
        })()}
    </div>
  );
}
