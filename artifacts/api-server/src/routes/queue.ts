import { Router, type IRouter } from "express";
import { eq, and, sql, desc } from "drizzle-orm";
import { db, queueEntriesTable, routesTable, stopsTable, usersTable, vehiclesTable } from "@workspace/db";
import { JoinQueueBody, CheckinQueueBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { getWalletBalance } from "../lib/wallet";
import {
  expireStaleCalls,
  generateBoardCode,
  generateBoardToken,
  hydrateQueueEntry,
  formatQueueEntryDetail,
  computeWaitEstimate,
  verifyStopQrToken,
  haversineMeters,
} from "../lib/queue";

const router: IRouter = Router();

router.post("/queue/join", requireAuth, async (req, res) => {
  await expireStaleCalls();

  const parsed = JoinQueueBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Please select a valid route" });
  }

  const [route] = await db
    .select()
    .from(routesTable)
    .where(and(eq(routesTable.id, parsed.data.routeId), eq(routesTable.active, true)))
    .limit(1);

  if (!route) {
    return res.status(404).json({ error: "Route not found or inactive" });
  }

  // Check for existing active queue entry
  const existing = await db
    .select({ id: queueEntriesTable.id })
    .from(queueEntriesTable)
    .where(
      and(
        eq(queueEntriesTable.userId, req.user!.id),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`,
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return res.status(409).json({
      error: "You already have an active queue entry. Cancel it before joining another route.",
    });
  }

  // Joining does NOT deduct tickets, but blocks if balance < tickets_required
  const balance = await getWalletBalance(req.user!.id);
  if (balance < route.ticketsRequired) {
    return res.status(402).json({
      error: `Not enough tickets: this route requires ${route.ticketsRequired} ticket(s), and your balance is ${balance}. Please top up first.`,
      code: "INSUFFICIENT_TICKETS",
      details: { required: route.ticketsRequired, balance },
    });
  }

  const [created] = await db
    .insert(queueEntriesTable)
    .values({
      userId: req.user!.id,
      routeId: route.id,
      partySize: 1,
      ticketsNeeded: route.ticketsRequired,
      status: "WAITING_REMOTE",
      boardCode: generateBoardCode(),
      boardToken: generateBoardToken(),
      paidAtStand: false,
    })
    .returning();

  const detail = await hydrateQueueEntry(created!.id, false);
  return res.status(201).json(detail);
});

router.get("/queue/me", requireAuth, async (req, res) => {
  await expireStaleCalls();

  const walletBalance = await getWalletBalance(req.user!.id);

  // Return active entry if present; otherwise return most recent entry from last 30 mins (so BOARDED/MISSED is visible)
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
        eq(queueEntriesTable.userId, req.user!.id),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`,
      ),
    )
    .orderBy(desc(queueEntriesTable.joinedAt))
    .limit(1);

  const active = activeRows[0];
  if (!active) {
    return res.json({
      entry: null,
      position: null,
      totalPresent: 0,
      totalWaiting: 0,
      eta: { available: false, minMin: null, maxMin: null },
      walletBalance,
    });
  }

  const entry = active.entry;
  const includeBoardToken = entry.status === "CALLED";

  const [presentCountRow] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(queueEntriesTable)
    .where(
      and(eq(queueEntriesTable.routeId, entry.routeId), eq(queueEntriesTable.status, "PRESENT")),
    );
  const totalPresent = Number(presentCountRow?.cnt ?? 0);

  const [waitingCountRow] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(queueEntriesTable)
    .where(
      and(
        eq(queueEntriesTable.routeId, entry.routeId),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT')`,
      ),
    );
  const totalWaiting = Number(waitingCountRow?.cnt ?? 0);

  let position: number | null = null;
  if (entry.status === "PRESENT" && entry.checkInAt) {
    const [aheadRow] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(queueEntriesTable)
      .where(
        and(
          eq(queueEntriesTable.routeId, entry.routeId),
          eq(queueEntriesTable.status, "PRESENT"),
          sql`${queueEntriesTable.checkInAt} < ${entry.checkInAt}`,
        ),
      );
    position = Number(aheadRow?.cnt ?? 0) + 1;
  } else if (entry.status === "CALLED") {
    position = 0;
  }

  const eta =
    entry.status === "PRESENT" && position
      ? await computeWaitEstimate(entry.routeId, position)
      : entry.status === "WAITING_REMOTE"
        ? await computeWaitEstimate(entry.routeId, totalPresent + 1)
        : { available: false, minMin: null, maxMin: null };

  return res.json({
    entry: formatQueueEntryDetail(active, includeBoardToken),
    position,
    totalPresent,
    totalWaiting,
    eta,
    walletBalance,
  });
});

router.post("/queue/checkin", requireAuth, async (req, res) => {
  await expireStaleCalls();

  const parsed = CheckinQueueBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid stop check-in payload" });
  }

  const stopCode = parsed.data.stopCode.trim().toUpperCase();
  const [stop] = await db
    .select()
    .from(stopsTable)
    .where(eq(stopsTable.code, stopCode))
    .limit(1);

  if (!stop) {
    return res.status(404).json({ error: "Stop not found" });
  }

  if (!verifyStopQrToken(stop.qrSecret, stop.code, parsed.data.token.trim())) {
    return res.status(400).json({
      error: "Check-in QR code is invalid or expired. Scan the current QR at the stop or ask the marshal.",
    });
  }

  const activeRows = await db
    .select({ entry: queueEntriesTable, route: routesTable })
    .from(queueEntriesTable)
    .innerJoin(routesTable, eq(queueEntriesTable.routeId, routesTable.id))
    .where(
      and(
        eq(queueEntriesTable.userId, req.user!.id),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`,
      ),
    )
    .limit(1);

  const active = activeRows[0];
  if (!active) {
    return res.status(400).json({ error: "You are not currently in a queue. Join a route first." });
  }

  if (active.route.fromStopId !== stop.id) {
    return res.status(400).json({
      error: `Wrong stop: your active queue starts at another stop, not ${stop.name}.`,
    });
  }

  if (active.entry.status !== "WAITING_REMOTE") {
    const detail = await hydrateQueueEntry(active.entry.id, active.entry.status === "CALLED");
    return res.json(detail);
  }

  let distanceM: number | null = null;
  if (
    typeof parsed.data.lat === "number" &&
    typeof parsed.data.lng === "number" &&
    typeof stop.lat === "number" &&
    typeof stop.lng === "number"
  ) {
    distanceM = Math.round(haversineMeters(parsed.data.lat, parsed.data.lng, stop.lat, stop.lng));
  }

  await db
    .update(queueEntriesTable)
    .set({
      status: "PRESENT",
      checkInAt: new Date(),
      checkInMethod: "QR",
      checkInLat: parsed.data.lat ?? null,
      checkInLng: parsed.data.lng ?? null,
      checkInDistanceM: distanceM,
    })
    .where(eq(queueEntriesTable.id, active.entry.id));

  const detail = await hydrateQueueEntry(active.entry.id, false);
  return res.json(detail);
});

router.post("/queue/cancel", requireAuth, async (req, res) => {
  await expireStaleCalls();

  const updated = await db
    .update(queueEntriesTable)
    .set({ status: "CANCELLED" })
    .where(
      and(
        eq(queueEntriesTable.userId, req.user!.id),
        sql`${queueEntriesTable.status} IN ('WAITING_REMOTE', 'PRESENT', 'CALLED')`,
      ),
    )
    .returning({ id: queueEntriesTable.id });

  if (updated.length === 0) {
    return res.status(400).json({ error: "No active queue entry to cancel" });
  }

  return res.json({ message: "Queue entry cancelled. No tickets were deducted." });
});

router.get("/queue/history", requireAuth, async (req, res) => {
  const rows = await db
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
    .where(eq(queueEntriesTable.userId, req.user!.id))
    .orderBy(desc(queueEntriesTable.joinedAt))
    .limit(30);

  return res.json(rows.map((r) => formatQueueEntryDetail(r, r.entry.status === "CALLED")));
});

export default router;
