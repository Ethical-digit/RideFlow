import crypto from "crypto";
import { Router, type IRouter } from "express";
import { eq, asc, desc, sql, gte } from "drizzle-orm";
import {
  db,
  stopsTable,
  routesTable,
  vehiclesTable,
  queueEntriesTable,
  paymentsTable,
  departuresTable,
  auditLogTable,
  usersTable,
} from "@workspace/db";
import {
  AdminCreateStopBody,
  AdminUpdateStopBody,
  AdminCreateRouteBody,
  AdminUpdateRouteBody,
  AdminCreateVehicleBody,
  AdminUpdateVehicleBody,
  AdminUpdateSettingsBody,
} from "@workspace/api-zod";
import { requireRole } from "../lib/auth";
import { getAppSettings, updateAppSettings, writeAuditLog } from "../lib/settings";
import { expireStaleCalls } from "../lib/queue";

const router: IRouter = Router();

// Dashboard stats
router.get("/admin/stats", requireRole("ADMIN"), async (_req, res) => {
  await expireStaleCalls();

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const [
    statusCounts,
    boardedTodayRow,
    paymentsTodayRow,
    avgWaitRow,
    hourlyBoardings,
    routeRows,
    routeQueueRows,
    routeBoardedRows,
    demoDepsRow,
  ] = await Promise.all([
    db
      .select({
        status: queueEntriesTable.status,
        cnt: sql<number>`count(*)::int`,
      })
      .from(queueEntriesTable)
      .where(sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`)
      .groupBy(queueEntriesTable.status),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(queueEntriesTable)
      .where(sql`${queueEntriesTable.status} = 'BOARDED' AND ${queueEntriesTable.boardedAt} >= ${todayStart}`),

    db
      .select({
        tickets: sql<number>`coalesce(sum(${paymentsTable.tickets}), 0)::int`,
        revenueKobo: sql<number>`coalesce(sum(${paymentsTable.amountKobo}), 0)::int`,
      })
      .from(paymentsTable)
      .where(sql`${paymentsTable.status} = 'SUCCESS' AND ${paymentsTable.verifiedAt} >= ${todayStart}`),

    db
      .select({
        avgSec: sql<number | null>`avg(extract(epoch from (${queueEntriesTable.boardedAt} - ${queueEntriesTable.checkInAt})))`,
      })
      .from(queueEntriesTable)
      .where(
        sql`${queueEntriesTable.status} = 'BOARDED' AND ${queueEntriesTable.checkInAt} IS NOT NULL AND ${queueEntriesTable.boardedAt} IS NOT NULL`,
      ),

    db.execute(sql`
      SELECT to_char(date_trunc('hour', departed_at AT TIME ZONE 'Africa/Lagos'), 'HH24:00') AS hour,
             coalesce(sum(passengers_boarded), 0)::int AS count
      FROM departures
      WHERE departed_at >= NOW() - INTERVAL '12 hours'
      GROUP BY 1
      ORDER BY 1 ASC
    `),

    db
      .select({ route: routesTable, stop: stopsTable })
      .from(routesTable)
      .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
      .orderBy(asc(routesTable.id)),

    db
      .select({
        routeId: queueEntriesTable.routeId,
        status: queueEntriesTable.status,
        cnt: sql<number>`count(*)::int`,
      })
      .from(queueEntriesTable)
      .where(sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`)
      .groupBy(queueEntriesTable.routeId, queueEntriesTable.status),

    db
      .select({
        routeId: queueEntriesTable.routeId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(queueEntriesTable)
      .where(sql`${queueEntriesTable.status} = 'BOARDED' AND ${queueEntriesTable.boardedAt} >= ${todayStart}`)
      .groupBy(queueEntriesTable.routeId),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(departuresTable)
      .where(eq(departuresTable.isDemo, true)),
  ]);

  const statusMap = new Map(statusCounts.map((r) => [r.status, Number(r.cnt)]));
  const rqMap = new Map<string, number>();
  for (const r of routeQueueRows) {
    rqMap.set(`${r.routeId}:${r.status}`, Number(r.cnt));
  }
  const rbMap = new Map(routeBoardedRows.map((r) => [r.routeId, Number(r.cnt)]));

  const revenueTodayKobo = Number(paymentsTodayRow[0]?.revenueKobo ?? 0);
  const avgSec = avgWaitRow[0]?.avgSec;
  const avgWaitMinutes = avgSec !== null && avgSec !== undefined ? Math.round((Number(avgSec) / 60) * 10) / 10 : null;

  return res.json({
    waitingNow: statusMap.get("WAITING_REMOTE") ?? 0,
    presentNow: statusMap.get("PRESENT") ?? 0,
    calledNow: statusMap.get("CALLED") ?? 0,
    boardedToday: Number(boardedTodayRow[0]?.cnt ?? 0),
    ticketsSoldToday: Number(paymentsTodayRow[0]?.tickets ?? 0),
    revenueTodayKobo,
    revenueTodayNaira: Math.round(revenueTodayKobo / 100),
    avgWaitMinutes,
    boardingsPerHour: (hourlyBoardings.rows as Array<{ hour: string; count: number }>).map((r) => ({
      hour: r.hour,
      count: Number(r.count),
    })),
    routeQueues: routeRows.map(({ route, stop }) => ({
      routeId: route.id,
      routeName: route.name,
      fromStopName: stop.name,
      mode: route.mode,
      ticketsRequired: route.ticketsRequired,
      waitingRemote: rqMap.get(`${route.id}:WAITING_REMOTE`) ?? 0,
      present: rqMap.get(`${route.id}:PRESENT`) ?? 0,
      called: rqMap.get(`${route.id}:CALLED`) ?? 0,
      boardedToday: rbMap.get(route.id) ?? 0,
    })),
    isDemoData: Number(demoDepsRow[0]?.cnt ?? 0) > 0,
  });
});

// Stops CRUD
router.get("/admin/stops", requireRole("ADMIN", "DISPATCHER"), async (_req, res) => {
  const stops = await db.select().from(stopsTable).orderBy(asc(stopsTable.id));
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

router.post("/admin/stops", requireRole("ADMIN"), async (req, res) => {
  const parsed = AdminCreateStopBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid stop input" });
  }

  try {
    const [created] = await db
      .insert(stopsTable)
      .values({
        code: parsed.data.code.trim().toUpperCase(),
        name: parsed.data.name.trim(),
        lat: parsed.data.lat ?? null,
        lng: parsed.data.lng ?? null,
        qrSecret: crypto.randomBytes(24).toString("hex"),
        active: parsed.data.active ?? true,
      })
      .returning();

    await writeAuditLog({
      actorId: req.user!.id,
      action: "STOP_CREATED",
      entity: "stop",
      entityId: String(created!.id),
      reason: `Created stop ${created!.name} (${created!.code})`,
    });

    return res.status(201).json({
      id: created!.id,
      code: created!.code,
      name: created!.name,
      lat: created!.lat,
      lng: created!.lng,
      active: created!.active,
    });
  } catch (err: any) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "A stop with this code already exists" });
    }
    throw err;
  }
});

router.put("/admin/stops/:id", requireRole("ADMIN"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = AdminUpdateStopBody.safeParse(req.body);
  if (!Number.isFinite(id) || !parsed.success) {
    return res.status(400).json({ error: "Invalid stop update" });
  }

  const updateFields: Partial<typeof stopsTable.$inferInsert> = {};
  if (parsed.data.code !== undefined) updateFields.code = parsed.data.code.trim().toUpperCase();
  if (parsed.data.name !== undefined) updateFields.name = parsed.data.name.trim();
  if (parsed.data.lat !== undefined) updateFields.lat = parsed.data.lat;
  if (parsed.data.lng !== undefined) updateFields.lng = parsed.data.lng;
  if (parsed.data.active !== undefined) updateFields.active = parsed.data.active;

  const [updated] = await db
    .update(stopsTable)
    .set(updateFields)
    .where(eq(stopsTable.id, id))
    .returning();

  if (!updated) {
    return res.status(404).json({ error: "Stop not found" });
  }

  await writeAuditLog({
    actorId: req.user!.id,
    action: "STOP_UPDATED",
    entity: "stop",
    entityId: String(updated.id),
    reason: `Updated stop ${updated.name}`,
    meta: updateFields,
  });

  return res.json({
    id: updated.id,
    code: updated.code,
    name: updated.name,
    lat: updated.lat,
    lng: updated.lng,
    active: updated.active,
  });
});

// Routes CRUD
router.get("/admin/routes", requireRole("ADMIN", "DISPATCHER", "CONDUCTOR"), async (_req, res) => {
  const rows = await db
    .select({ route: routesTable, stop: stopsTable })
    .from(routesTable)
    .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
    .orderBy(asc(routesTable.id));

  return res.json(
    rows.map(({ route, stop }) => ({
      id: route.id,
      name: route.name,
      fromStopId: stop.id,
      fromStopName: stop.name,
      fromStopCode: stop.code,
      toName: route.toName,
      ticketsRequired: route.ticketsRequired,
      mode: route.mode,
      active: route.active,
    })),
  );
});

router.post("/admin/routes", requireRole("ADMIN"), async (req, res) => {
  const parsed = AdminCreateRouteBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid route input" });
  }

  const [stop] = await db
    .select()
    .from(stopsTable)
    .where(eq(stopsTable.id, parsed.data.fromStopId))
    .limit(1);
  if (!stop) {
    return res.status(404).json({ error: "Origin stop not found" });
  }

  const [created] = await db
    .insert(routesTable)
    .values({
      name: parsed.data.name.trim(),
      fromStopId: parsed.data.fromStopId,
      toName: parsed.data.toName.trim(),
      ticketsRequired: parsed.data.ticketsRequired,
      mode: parsed.data.mode,
      active: parsed.data.active ?? true,
    })
    .returning();

  await writeAuditLog({
    actorId: req.user!.id,
    action: "ROUTE_CREATED",
    entity: "route",
    entityId: String(created!.id),
    reason: `Created route ${created!.name} (${created!.ticketsRequired} tickets)`,
  });

  return res.status(201).json({
    id: created!.id,
    name: created!.name,
    fromStopId: stop.id,
    fromStopName: stop.name,
    fromStopCode: stop.code,
    toName: created!.toName,
    ticketsRequired: created!.ticketsRequired,
    mode: created!.mode,
    active: created!.active,
  });
});

router.put("/admin/routes/:id", requireRole("ADMIN"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = AdminUpdateRouteBody.safeParse(req.body);
  if (!Number.isFinite(id) || !parsed.success) {
    return res.status(400).json({ error: "Invalid route update" });
  }

  const updateFields: Partial<typeof routesTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) updateFields.name = parsed.data.name.trim();
  if (parsed.data.fromStopId !== undefined) updateFields.fromStopId = parsed.data.fromStopId;
  if (parsed.data.toName !== undefined) updateFields.toName = parsed.data.toName.trim();
  if (parsed.data.ticketsRequired !== undefined) updateFields.ticketsRequired = parsed.data.ticketsRequired;
  if (parsed.data.mode !== undefined) updateFields.mode = parsed.data.mode;
  if (parsed.data.active !== undefined) updateFields.active = parsed.data.active;

  const [updated] = await db
    .update(routesTable)
    .set(updateFields)
    .where(eq(routesTable.id, id))
    .returning();

  if (!updated) {
    return res.status(404).json({ error: "Route not found" });
  }

  const [stop] = await db
    .select()
    .from(stopsTable)
    .where(eq(stopsTable.id, updated.fromStopId))
    .limit(1);

  await writeAuditLog({
    actorId: req.user!.id,
    action: "ROUTE_UPDATED",
    entity: "route",
    entityId: String(updated.id),
    reason: `Updated route ${updated.name}`,
    meta: updateFields,
  });

  return res.json({
    id: updated.id,
    name: updated.name,
    fromStopId: updated.fromStopId,
    fromStopName: stop?.name || "",
    fromStopCode: stop?.code || "",
    toName: updated.toName,
    ticketsRequired: updated.ticketsRequired,
    mode: updated.mode,
    active: updated.active,
  });
});

// Vehicles CRUD (GET also accessible to DISPATCHER/CONDUCTOR for vehicle selectors)
router.get("/admin/vehicles", requireRole("ADMIN", "DISPATCHER", "CONDUCTOR"), async (_req, res) => {
  const vehicles = await db.select().from(vehiclesTable).orderBy(asc(vehiclesTable.id));
  return res.json(vehicles);
});

router.post("/admin/vehicles", requireRole("ADMIN"), async (req, res) => {
  const parsed = AdminCreateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid vehicle input" });
  }

  try {
    const [created] = await db
      .insert(vehiclesTable)
      .values({
        code: parsed.data.code.trim().toUpperCase(),
        mode: parsed.data.mode,
        seats: parsed.data.seats,
        active: parsed.data.active ?? true,
      })
      .returning();

    await writeAuditLog({
      actorId: req.user!.id,
      action: "VEHICLE_CREATED",
      entity: "vehicle",
      entityId: String(created!.id),
      reason: `Created vehicle ${created!.code} (${created!.seats} seats)`,
    });

    return res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "A vehicle with this code already exists" });
    }
    throw err;
  }
});

router.put("/admin/vehicles/:id", requireRole("ADMIN"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = AdminUpdateVehicleBody.safeParse(req.body);
  if (!Number.isFinite(id) || !parsed.success) {
    return res.status(400).json({ error: "Invalid vehicle update" });
  }

  const updateFields: Partial<typeof vehiclesTable.$inferInsert> = {};
  if (parsed.data.code !== undefined) updateFields.code = parsed.data.code.trim().toUpperCase();
  if (parsed.data.mode !== undefined) updateFields.mode = parsed.data.mode;
  if (parsed.data.seats !== undefined) updateFields.seats = parsed.data.seats;
  if (parsed.data.active !== undefined) updateFields.active = parsed.data.active;

  const [updated] = await db
    .update(vehiclesTable)
    .set(updateFields)
    .where(eq(vehiclesTable.id, id))
    .returning();

  if (!updated) {
    return res.status(404).json({ error: "Vehicle not found" });
  }

  await writeAuditLog({
    actorId: req.user!.id,
    action: "VEHICLE_UPDATED",
    entity: "vehicle",
    entityId: String(updated.id),
    reason: `Updated vehicle ${updated.code}`,
    meta: updateFields,
  });

  return res.json(updated);
});

// Settings
router.get("/admin/settings", requireRole("ADMIN"), async (_req, res) => {
  const settings = await getAppSettings();
  return res.json(settings);
});

router.put("/admin/settings", requireRole("ADMIN"), async (req, res) => {
  const parsed = AdminUpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid settings" });
  }

  const updated = await updateAppSettings(parsed.data);
  await writeAuditLog({
    actorId: req.user!.id,
    action: "SETTINGS_UPDATED",
    entity: "settings",
    entityId: "global",
    reason: "Updated operator configuration settings",
    meta: parsed.data,
  });

  return res.json(updated);
});

// Payments list
router.get("/admin/payments", requireRole("ADMIN"), async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  const statusFilter = typeof req.query.status === "string" ? req.query.status.trim().toUpperCase() : "";

  const rows = await db
    .select({
      payment: paymentsTable,
      user: usersTable,
    })
    .from(paymentsTable)
    .innerJoin(usersTable, eq(paymentsTable.userId, usersTable.id))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(100);

  const filtered = rows.filter(({ payment, user }) => {
    if (statusFilter && statusFilter !== "ALL" && payment.status !== statusFilter) return false;
    if (search) {
      const hay = `${payment.reference} ${user.name} ${user.email}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return res.json(
    filtered.map(({ payment, user }) => ({
      id: payment.id,
      reference: payment.reference,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      tickets: payment.tickets,
      amountKobo: payment.amountKobo,
      amountNaira: Math.round(payment.amountKobo / 100),
      status: payment.status,
      provider: payment.provider,
      verifiedAt: payment.verifiedAt ? payment.verifiedAt.toISOString() : null,
      createdAt: payment.createdAt.toISOString(),
    })),
  );
});

// Audit log
router.get("/admin/audit", requireRole("ADMIN"), async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  const actionFilter = typeof req.query.action === "string" ? req.query.action.trim().toUpperCase() : "";

  const rows = await db
    .select({
      log: auditLogTable,
      actor: usersTable,
    })
    .from(auditLogTable)
    .leftJoin(usersTable, eq(auditLogTable.actorId, usersTable.id))
    .orderBy(desc(auditLogTable.createdAt))
    .limit(150);

  const filtered = rows.filter(({ log, actor }) => {
    if (actionFilter && actionFilter !== "ALL" && log.action !== actionFilter) return false;
    if (search) {
      const hay = `${log.action} ${log.entity} ${log.entityId} ${log.reason || ""} ${actor?.name || ""} ${actor?.email || ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return res.json(
    filtered.map(({ log, actor }) => ({
      id: log.id,
      actorId: log.actorId,
      actorName: actor?.name ?? null,
      actorEmail: actor?.email ?? null,
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      reason: log.reason,
      meta: (log.meta as Record<string, unknown> | null) ?? null,
      createdAt: log.createdAt.toISOString(),
    })),
  );
});

// CSV export of boardings (P1)
router.get("/admin/export.csv", requireRole("ADMIN"), async (_req, res) => {
  const rows = await db
    .select({
      entry: queueEntriesTable,
      route: routesTable,
      user: usersTable,
      vehicle: vehiclesTable,
    })
    .from(queueEntriesTable)
    .innerJoin(routesTable, eq(queueEntriesTable.routeId, routesTable.id))
    .leftJoin(usersTable, eq(queueEntriesTable.userId, usersTable.id))
    .leftJoin(vehiclesTable, eq(queueEntriesTable.vehicleId, vehiclesTable.id))
    .where(eq(queueEntriesTable.status, "BOARDED"))
    .orderBy(desc(queueEntriesTable.boardedAt))
    .limit(500);

  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = [
    "Entry ID",
    "Passenger",
    "Route",
    "Vehicle",
    "Tickets Used",
    "Paid At Stand",
    "Check-in At (UTC)",
    "Boarded At (UTC)",
    "Board Code",
  ].join(",");

  const lines = rows.map(({ entry, route, user, vehicle }) =>
    [
      esc(entry.id),
      esc(user?.name || entry.guestName || "Walk-up"),
      esc(route.name),
      esc(vehicle?.code || ""),
      esc(entry.paidAtStand ? 0 : entry.ticketsNeeded),
      esc(entry.paidAtStand ? "YES" : "NO"),
      esc(entry.checkInAt ? entry.checkInAt.toISOString() : ""),
      esc(entry.boardedAt ? entry.boardedAt.toISOString() : ""),
      esc(entry.boardCode),
    ].join(","),
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="oau-rideflow-boardings.csv"');
  return res.send([header, ...lines].join("\n"));
});

export default router;
