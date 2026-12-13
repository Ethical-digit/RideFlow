import { Router, type IRouter } from "express";
import { eq, and, asc, sql } from "drizzle-orm";
import { db, stopsTable, routesTable, queueEntriesTable } from "@workspace/db";
import { getAppSettings } from "../lib/settings";
import { getPaymentMode, getAppBaseUrl } from "../lib/novac";
import {
  computeWaitEstimate,
  expireStaleCalls,
  computeStopQrToken,
  getStopQrExpiryIso,
  QR_ROTATE_SECONDS,
} from "../lib/queue";
import { requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/config", async (_req, res) => {
  const settings = await getAppSettings();
  return res.json({
    ticketPriceKobo: settings.ticketPriceKobo,
    ticketPriceNaira: Math.round(settings.ticketPriceKobo / 100),
    callWindowSeconds: settings.callWindowSeconds,
    defaultBusSeats: settings.defaultBusSeats,
    defaultTricycleSeats: settings.defaultTricycleSeats,
    operatorName: settings.operatorName,
    maxTicketsPerPurchase: settings.maxTicketsPerPurchase,
    paymentMode: getPaymentMode(),
    sampleDataNotice: true,
  });
});

router.get("/stops", async (_req, res) => {
  const stops = await db
    .select()
    .from(stopsTable)
    .where(eq(stopsTable.active, true))
    .orderBy(asc(stopsTable.id));

  return res.json(
    stops.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      active: s.active,
    })),
  );
});

router.get("/routes", async (req, res) => {
  await expireStaleCalls();

  const stopIdRaw = req.query.stopId ? Number(req.query.stopId) : undefined;
  const whereClause =
    stopIdRaw && Number.isFinite(stopIdRaw)
      ? and(eq(routesTable.active, true), eq(routesTable.fromStopId, stopIdRaw))
      : eq(routesTable.active, true);

  const rows = await db
    .select({
      route: routesTable,
      stop: stopsTable,
    })
    .from(routesTable)
    .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
    .where(whereClause)
    .orderBy(asc(routesTable.id));

  const countRows = await db
    .select({
      routeId: queueEntriesTable.routeId,
      status: queueEntriesTable.status,
      cnt: sql<number>`count(*)::int`,
    })
    .from(queueEntriesTable)
    .where(sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`)
    .groupBy(queueEntriesTable.routeId, queueEntriesTable.status);

  const countMap = new Map<string, number>();
  for (const r of countRows) {
    countMap.set(`${r.routeId}:${r.status}`, Number(r.cnt));
  }

  const results = await Promise.all(
    rows.map(async ({ route, stop }) => {
      const presentCount = countMap.get(`${route.id}:PRESENT`) ?? 0;
      const waitingRemoteCount = countMap.get(`${route.id}:WAITING_REMOTE`) ?? 0;
      const calledCount = countMap.get(`${route.id}:CALLED`) ?? 0;
      const eta = await computeWaitEstimate(route.id, presentCount + 1);

      return {
        id: route.id,
        name: route.name,
        fromStopId: stop.id,
        fromStopName: stop.name,
        fromStopCode: stop.code,
        toName: route.toName,
        ticketsRequired: route.ticketsRequired,
        mode: route.mode,
        active: route.active,
        presentCount,
        waitingRemoteCount,
        calledCount,
        eta,
      };
    }),
  );

  return res.json(results);
});

router.get("/stops/:id/qr", requireRole("ADMIN", "DISPATCHER"), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid stop ID" });
  }

  const [stop] = await db
    .select()
    .from(stopsTable)
    .where(eq(stopsTable.id, id))
    .limit(1);

  if (!stop) {
    return res.status(404).json({ error: "Stop not found" });
  }

  const token = computeStopQrToken(stop.qrSecret, stop.code, 0);
  const baseUrl = getAppBaseUrl(req);
  const checkinUrl = `${baseUrl}/checkin?stop=${encodeURIComponent(stop.code)}&t=${encodeURIComponent(token)}`;

  return res.json({
    stopId: stop.id,
    stopCode: stop.code,
    stopName: stop.name,
    checkinUrl,
    token,
    expiresAt: getStopQrExpiryIso(),
    rotatesEverySeconds: QR_ROTATE_SECONDS,
  });
});

export default router;
