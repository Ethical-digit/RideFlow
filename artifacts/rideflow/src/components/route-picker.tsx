import { useEffect } from "react";
import { useAdminListRoutes, getAdminListRoutesQueryKey, useListStops, getListStopsQueryKey } from "@workspace/api-client-react";
import { Skel } from "./states";

export function RoutePicker({ stopId, setStopId, routeId, setRouteId, allowAny = false }: {
  stopId: number | null; setStopId: (n: number | null) => void; routeId: number | null; setRouteId: (n: number | null) => void; allowAny?: boolean;
}) {
  const stops = useListStops({ query: { queryKey: getListStopsQueryKey() } });
  const routes = useAdminListRoutes({ query: { queryKey: getAdminListRoutesQueryKey() } });
  const list = (routes.data ?? []).filter((r) => r.active && (stopId == null || r.fromStopId === stopId));
  const firstRoute = list[0]?.id;
  useEffect(() => {
    if (!allowAny && routeId == null && firstRoute != null) setRouteId(firstRoute);
  }, [allowAny, routeId, firstRoute, setRouteId]);

  if (stops.isLoading || routes.isLoading) return <div className="grid gap-3 sm:grid-cols-2"><Skel className="h-12" /><Skel className="h-12" /></div>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="rf-label" htmlFor="pick-stop">Stop</label>
        <select id="pick-stop" className="rf-input font-semibold" value={stopId ?? ""} data-testid="select-stop"
          onChange={(e) => { setStopId(e.target.value ? Number(e.target.value) : null); setRouteId(null); }}>
          <option value="">All stops</option>
          {stops.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div>
        <label className="rf-label" htmlFor="pick-route">Route</label>
        <select id="pick-route" className="rf-input font-semibold" value={routeId ?? ""} data-testid="select-route"
          onChange={(e) => setRouteId(e.target.value ? Number(e.target.value) : null)}>
          {allowAny && <option value="">Any route</option>}
          {list.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.ticketsRequired}t)</option>)}
        </select>
      </div>
    </div>
  );
}
