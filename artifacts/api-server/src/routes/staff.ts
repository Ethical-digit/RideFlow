import { Router, type IRouter } from "express";
import rateLimit from "express-rate-limit";
import { eq, and, asc, desc, sql, gte } from "drizzle-orm";
import {
  db,
  routesTable,
  stopsTable,
  queueEntriesTable,
  usersTable,
  vehiclesTable,
} from "@workspace/db";
import {
  StaffVehicleArriveBody,
  StaffManualCheckinBody,
  StaffAddWalkupBody,
  StaffRemoveEntryBody,
  BoardPassengerBody,
} from "@workspace/api-zod";
import { requireRole } from "../lib/auth";
import { writeAuditLog } from "../lib/settings";
import {
  expireStaleCalls,
  formatQueueEntryDetail,
  hydrateQueueEntry,
  callNextPassengers,
  boardPassengerAtomic,
  generateBoardCode,
  generateBoardToken,
} from "../lib/queue";

const router: IRouter = Router();

const boardLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many scan attempts. Please slow down slightly." },
});

router.get("/staff/queue", requireRole("DISPATCHER", "ADMIN"), async (req, res) => {
  await expireStaleCalls();

  const routeId = Number(req.query.routeId);
  if (!Number.isFinite(routeId)) {
    return res.status(400).json({ error: "routeId query parameter is required" });
  }

  const routeRows = await db
    .select({ route: routesTable, stop: stopsTable })
    .from(routesTable)
    .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
    .where(eq(routesTable.id, routeId))
    .limit(1);

  const routeRow = routeRows[0];
  if (!routeRow) {
    return res.status(404).json({ error: "Route not found" });
  }

  const activeRows = await db
    .select({
      entry: queueEntriesTable,
      route: routesTable,
      stop: stopsTable,
      user: usersTable,
      vehicle: vehiclesTable,
    })
    .from(queueEntriesTable)
    .innerJoin(routesTable, eq(queueEntriesTable.routeId, routesTable.id))
    .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
    .leftJoin(usersTable, eq(queueEntriesTable.userId, usersTable.id))
    .leftJoin(vehiclesTable, eq(queueEntriesTable.vehicleId, vehiclesTable.id))
    .where(
      and(
        eq(queueEntriesTable.routeId, routeId),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`,
      ),
    )
    .orderBy(asc(queueEntriesTable.checkInAt), asc(queueEntriesTable.joinedAt));

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const recentBoardedRows = await db
    .select({
      entry: queueEntriesTable,
      route: routesTable,
      stop: stopsTable,
      user: usersTable,
      vehicle: vehiclesTable,
    })
    .from(queueEntriesTable)
    .innerJoin(routesTable, eq(queueEntriesTable.routeId, routesTable.id))
    .innerJoin(stopsTable, eq(routesTable.fromStopId, stopsTable.id))
    .leftJoin(usersTable, eq(queueEntriesTable.userId, usersTable.id))
    .leftJoin(vehiclesTable, eq(queueEntriesTable.vehicleId, vehiclesTable.id))
    .where(
      and(
        eq(queueEntriesTable.routeId, routeId),
        eq(queueEntriesTable.status, "BOARDED"),
        gte(queueEntriesTable.boardedAt, todayStart),
      ),
    )
    .orderBy(desc(queueEntriesTable.boardedAt))
    .limit(20);

  const called = activeRows
    .filter((r) => r.entry.status === "CALLED")
    .map((r) => formatQueueEntryDetail(r, false));
  const present = activeRows
    .filter((r) => r.entry.status === "PRESENT")
    .map((r) => formatQueueEntryDetail(r, false));
  const waitingRemote = activeRows
    .filter((r) => r.entry.status === "WAITING_REMOTE")
    .map((r) => formatQueueEntryDetail(r, false));
  const recentBoarded = recentBoardedRows.map((r) => formatQueueEntryDetail(r, false));

  return res.json({
    route: {
      id: routeRow.route.id,
      name: routeRow.route.name,
      fromStopId: routeRow.stop.id,
      fromStopName: routeRow.stop.name,
      fromStopCode: routeRow.stop.code,
      toName: routeRow.route.toName,
      ticketsRequired: routeRow.route.ticketsRequired,
      mode: routeRow.route.mode,
      active: routeRow.route.active,
    },
    counts: {
      called: called.length,
      present: present.length,
      waitingRemote: waitingRemote.length,
      boardedToday: recentBoarded.length,
    },
    called,
    present,
    waitingRemote,
    recentBoarded,
  });
});

router.post("/staff/arrive", requireRole("DISPATCHER", "ADMIN"), async (req, res) => {
  const parsed = StaffVehicleArriveBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid arrival input" });
  }

  try {
    const result = await callNextPassengers({
      routeId: parsed.data.routeId,
      vehicleId: parsed.data.vehicleId,
      freeSeats: parsed.data.freeSeats,
      actorId: req.user!.id,
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(err?.statusCode || 500).json({ error: err?.message || "Failed to call passengers" });
  }
});

router.post("/staff/manual-checkin", requireRole("DISPATCHER", "ADMIN"), async (req, res) => {
  await expireStaleCalls();

  const parsed = StaffManualCheckinBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Provide entryId and a reason for manual check-in" });
  }

  const [entry] = await db
    .select()
    .from(queueEntriesTable)
    .where(eq(queueEntriesTable.id, parsed.data.entryId))
    .limit(1);

  if (!entry) {
    return res.status(404).json({ error: "Queue entry not found" });
  }
  if (entry.status !== "WAITING_REMOTE") {
    return res.status(409).json({ error: `Cannot check in entry with status ${entry.status}` });
  }

  await db
    .update(queueEntriesTable)
    .set({
      status: "PRESENT",
      checkInAt: new Date(),
      checkInMethod: "MANUAL",
    })
    .where(eq(queueEntriesTable.id, entry.id));

  await writeAuditLog({
    actorId: req.user!.id,
    action: "MANUAL_CHECKIN",
    entity: "queue_entry",
    entityId: entry.id,
    reason: parsed.data.reason.trim(),
    meta: { routeId: entry.routeId, boardCode: entry.boardCode },
  });

  const detail = await hydrateQueueEntry(entry.id, false);
  return res.json(detail);
});

router.post("/staff/walkup", requireRole("DISPATCHER", "ADMIN"), async (req, res) => {
  const parsed = StaffAddWalkupBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid walk-up data" });
  }

  const [route] = await db
    .select()
    .from(routesTable)
    .where(eq(routesTable.id, parsed.data.routeId))
    .limit(1);

  if (!route) {
    return res.status(404).json({ error: "Route not found" });
  }

  const [created] = await db
    .insert(queueEntriesTable)
    .values({
      userId: null,
      guestName: parsed.data.name.trim(),
      guestPhone: parsed.data.phone?.trim() || null,
      routeId: route.id,
      partySize: 1,
      ticketsNeeded: route.ticketsRequired,
      status: "PRESENT",
      checkInAt: new Date(),
      checkInMethod: "WALKUP",
      boardCode: generateBoardCode(),
      boardToken: generateBoardToken(),
      paidAtStand: parsed.data.paidAtStand,
    })
    .returning();

  await writeAuditLog({
    actorId: req.user!.id,
    action: "WALKUP_ADDED",
    entity: "queue_entry",
    entityId: created!.id,
    reason: `Walk-up passenger ${created!.guestName} added at stop`,
    meta: { routeId: route.id, paidAtStand: created!.paidAtStand, boardCode: created!.boardCode },
  });

  const detail = await hydrateQueueEntry(created!.id, false);
  return res.status(201).json(detail);
});

router.post("/staff/remove", requireRole("DISPATCHER", "ADMIN"), async (req, res) => {
  const parsed = StaffRemoveEntryBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Provide entryId and a reason" });
  }

  const [entry] = await db
    .select()
    .from(queueEntriesTable)
    .where(eq(queueEntriesTable.id, parsed.data.entryId))
    .limit(1);

  if (!entry) {
    return res.status(404).json({ error: "Queue entry not found" });
  }

  const newStatus = entry.status === "CALLED" ? "MISSED" : "CANCELLED";
  await db
    .update(queueEntriesTable)
    .set({ status: newStatus })
    .where(eq(queueEntriesTable.id, entry.id));

  await writeAuditLog({
    actorId: req.user!.id,
    action: "STAFF_REMOVE_ENTRY",
    entity: "queue_entry",
    entityId: entry.id,
    reason: parsed.data.reason.trim(),
    meta: { previousStatus: entry.status, newStatus, routeId: entry.routeId },
  });

  return res.json({ message: `Passenger marked as ${newStatus}` });
});

router.post("/board", boardLimiter, requireRole("CONDUCTOR", "DISPATCHER", "ADMIN"), async (req, res) => {
  const parsed = BoardPassengerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid boarding request" });
  }

  const result = await boardPassengerAtomic({
    token: parsed.data.token,
    code: parsed.data.code,
    routeId: parsed.data.routeId,
    vehicleId: parsed.data.vehicleId,
    actorId: req.user!.id,
  });

  if (!result.ok) {
    return res.status(result.statusCode).json({ error: result.error, code: result.code });
  }

  return res.json(result.data);
});

export default router;
