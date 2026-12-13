import crypto from "crypto";
import { sql, eq, desc, and, gte } from "drizzle-orm";
import {
  db,
  routesTable,
  stopsTable,
  vehiclesTable,
  queueEntriesTable,
  departuresTable,
  ticketLedgerTable,
  auditLogTable,
  usersTable,
} from "@workspace/db";
import { getAppSettings } from "./settings";

const BOARD_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateBoardCode(): string {
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += BOARD_CODE_ALPHABET[bytes[i]! % BOARD_CODE_ALPHABET.length];
  }
  return code;
}

export function generateBoardToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

export const QR_ROTATE_SECONDS = 300;

export function computeStopQrToken(qrSecret: string, stopCode: string, windowOffset = 0): string {
  const bucket = Math.floor(Date.now() / (QR_ROTATE_SECONDS * 1000)) + windowOffset;
  return crypto
    .createHmac("sha256", qrSecret)
    .update(`${stopCode.toUpperCase()}:${bucket}`)
    .digest("hex")
    .slice(0, 24);
}

export function verifyStopQrToken(qrSecret: string, stopCode: string, token: string): boolean {
  const expectedCurrent = computeStopQrToken(qrSecret, stopCode, 0);
  const expectedPrev = computeStopQrToken(qrSecret, stopCode, -1);
  const safeEqual = (a: string, b: string) => {
    const ab = Buffer.from(a);
    const bb = Buffer.from(b);
    return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
  };
  return safeEqual(token, expectedCurrent) || safeEqual(token, expectedPrev);
}

export function getStopQrExpiryIso(): string {
  const bucketMs = QR_ROTATE_SECONDS * 1000;
  const nextBucketStart = (Math.floor(Date.now() / bucketMs) + 1) * bucketMs;
  return new Date(nextBucketStart).toISOString();
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function expireStaleCalls(): Promise<number> {
  const res = await db.execute(
    sql`UPDATE queue_entries SET status = 'MISSED' WHERE status = 'CALLED' AND call_expires_at IS NOT NULL AND call_expires_at < NOW() RETURNING id`,
  );
  return res.rows.length;
}

export async function computeWaitEstimate(
  routeId: number,
  position: number,
): Promise<{ available: boolean; minMin: number | null; maxMin: number | null }> {
  const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const recent = await db
    .select()
    .from(departuresTable)
    .where(and(eq(departuresTable.routeId, routeId), gte(departuresTable.departedAt, threeHoursAgo)))
    .orderBy(desc(departuresTable.departedAt))
    .limit(5);

  if (recent.length < 3) {
    return { available: false, minMin: null, maxMin: null };
  }

  // Sort ascending by time to compute consecutive intervals
  const sorted = [...recent].sort((a, b) => a.departedAt.getTime() - b.departedAt.getTime());
  let intervalSum = 0;
  for (let i = 1; i < sorted.length; i++) {
    const diffMin = (sorted[i]!.departedAt.getTime() - sorted[i - 1]!.departedAt.getTime()) / 60000;
    intervalSum += Math.max(1, diffMin);
  }
  const avgInterval = intervalSum / (sorted.length - 1);
  const avgSeats =
    sorted.reduce((sum, d) => sum + Math.max(1, d.seatsOffered), 0) / sorted.length;

  const effectivePos = Math.max(1, position);
  const vehiclesNeeded = Math.max(1, Math.ceil(effectivePos / avgSeats));
  const mid = vehiclesNeeded * avgInterval;
  const minMin = Math.max(1, Math.round(mid * 0.7));
  const maxMin = Math.max(minMin + 1, Math.round(mid * 1.4));
  return { available: true, minMin, maxMin };
}

export async function hydrateQueueEntry(entryId: string, includeBoardToken = false) {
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
    .where(eq(queueEntriesTable.id, entryId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  return formatQueueEntryDetail(row, includeBoardToken);
}

export function formatQueueEntryDetail(
  row: {
    entry: typeof queueEntriesTable.$inferSelect;
    route: typeof routesTable.$inferSelect;
    stop: typeof stopsTable.$inferSelect;
    user: typeof usersTable.$inferSelect | null;
    vehicle: typeof vehiclesTable.$inferSelect | null;
  },
  includeBoardToken = false,
) {
  const { entry, route, stop, user, vehicle } = row;
  return {
    id: entry.id,
    userId: entry.userId,
    passengerName: user?.name || entry.guestName || "Walk-up Passenger",
    passengerPhone: user?.phone || entry.guestPhone || null,
    routeId: route.id,
    routeName: route.name,
    fromStopId: stop.id,
    fromStopCode: stop.code,
    fromStopName: stop.name,
    toName: route.toName,
    mode: route.mode as "BUS" | "TRICYCLE",
    partySize: entry.partySize,
    ticketsNeeded: entry.ticketsNeeded,
    status: entry.status as
      | "WAITING_REMOTE"
      | "PRESENT"
      | "CALLED"
      | "BOARDED"
      | "MISSED"
      | "CANCELLED",
    joinedAt: entry.joinedAt.toISOString(),
    checkInAt: entry.checkInAt ? entry.checkInAt.toISOString() : null,
    checkInMethod: entry.checkInMethod,
    calledAt: entry.calledAt ? entry.calledAt.toISOString() : null,
    callExpiresAt: entry.callExpiresAt ? entry.callExpiresAt.toISOString() : null,
    boardedAt: entry.boardedAt ? entry.boardedAt.toISOString() : null,
    vehicleId: entry.vehicleId,
    vehicleCode: vehicle?.code ?? null,
    boardCode: entry.boardCode,
    boardToken: includeBoardToken ? entry.boardToken : null,
    paidAtStand: entry.paidAtStand,
  };
}

export async function callNextPassengers(params: {
  routeId: number;
  vehicleId: number;
  freeSeats: number;
  actorId: string;
}) {
  await expireStaleCalls();
  const settings = await getAppSettings();

  const [route] = await db
    .select()
    .from(routesTable)
    .where(eq(routesTable.id, params.routeId))
    .limit(1);
  if (!route) {
    throw Object.assign(new Error("Route not found"), { statusCode: 404 });
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.id, params.vehicleId))
    .limit(1);
  if (!vehicle) {
    throw Object.assign(new Error("Vehicle not found"), { statusCode: 404 });
  }

  const txResult = await db.transaction(async (tx) => {
    const [dep] = await tx
      .insert(departuresTable)
      .values({
        routeId: route.id,
        vehicleId: vehicle.id,
        stopId: route.fromStopId,
        seatsOffered: params.freeSeats,
        passengersBoarded: 0,
        isDemo: false,
      })
      .returning();

    // Race-safe lock: FOR UPDATE SKIP LOCKED ensures concurrent dispatchers never double-call
    const selected = await tx.execute(
      sql`SELECT id FROM queue_entries
          WHERE route_id = ${route.id} AND status = 'PRESENT'
          ORDER BY check_in_at ASC NULLS LAST, joined_at ASC
          LIMIT ${params.freeSeats}
          FOR UPDATE SKIP LOCKED`,
    );

    const ids = (selected.rows as { id: string }[]).map((r) => r.id);
    if (ids.length > 0) {
      const expiresAt = new Date(Date.now() + settings.callWindowSeconds * 1000);
      const now = new Date();
      for (const id of ids) {
        await tx
          .update(queueEntriesTable)
          .set({
            status: "CALLED",
            calledAt: now,
            callExpiresAt: expiresAt,
            vehicleId: vehicle.id,
          })
          .where(eq(queueEntriesTable.id, id));
      }
    }

    await tx.insert(auditLogTable).values({
      actorId: params.actorId,
      action: "CALL_NEXT",
      entity: "departure",
      entityId: String(dep!.id),
      reason: `Called ${ids.length} of ${params.freeSeats} seats for ${vehicle.code} on ${route.name}`,
      meta: {
        routeId: route.id,
        vehicleId: vehicle.id,
        vehicleCode: vehicle.code,
        freeSeats: params.freeSeats,
        calledIds: ids,
      },
    });

    return { departureId: dep!.id, calledIds: ids };
  });

  const calledEntries = [];
  for (const id of txResult.calledIds) {
    const hydrated = await hydrateQueueEntry(id, false);
    if (hydrated) calledEntries.push(hydrated);
  }

  return {
    departureId: txResult.departureId,
    calledCount: calledEntries.length,
    calledEntries,
    vehicleCode: vehicle.code,
    freeSeats: params.freeSeats,
  };
}

export type BoardOutcome =
  | {
      ok: true;
      data: {
        status: "BOARDED";
        passengerName: string;
        routeName: string;
        vehicleCode: string | null;
        ticketsDeducted: number;
        remainingBalance: number | null;
        paidAtStand: boolean;
        boardedAt: string;
        boardCode: string;
      };
    }
  | {
      ok: false;
      statusCode: number;
      error: string;
      code: string;
    };

export async function boardPassengerAtomic(params: {
  token?: string;
  code?: string;
  routeId?: number | null;
  vehicleId?: number | null;
  actorId: string;
}): Promise<BoardOutcome> {
  const cleanToken = params.token?.trim();
  const cleanCode = params.code?.trim().toUpperCase();

  if (!cleanToken && !cleanCode) {
    return {
      ok: false,
      statusCode: 400,
      error: "Provide a boarding QR token or 6-character code",
      code: "MISSING_CODE",
    };
  }

  return db.transaction(async (tx) => {
    const found = cleanToken
      ? await tx.execute(
          sql`SELECT * FROM queue_entries WHERE board_token = ${cleanToken} FOR UPDATE`,
        )
      : await tx.execute(
          sql`SELECT * FROM queue_entries WHERE board_code = ${cleanCode} FOR UPDATE`,
        );

    const e = found.rows[0] as
      | {
          id: string;
          user_id: string | null;
          guest_name: string | null;
          route_id: number;
          tickets_needed: number;
          status: string;
          call_expires_at: Date | string | null;
          vehicle_id: number | null;
          board_code: string;
          paid_at_stand: boolean;
        }
      | undefined;

    if (!e) {
      return {
        ok: false,
        statusCode: 404,
        error: "Invalid boarding code or QR token",
        code: "INVALID_CODE",
      };
    }

    const [route] = await tx
      .select()
      .from(routesTable)
      .where(eq(routesTable.id, e.route_id))
      .limit(1);

    if (params.routeId && e.route_id !== params.routeId) {
      return {
        ok: false,
        statusCode: 409,
        error: `Wrong route: passenger is queued for ${route?.name || "another route"}`,
        code: "WRONG_ROUTE",
      };
    }

    if (e.status === "BOARDED") {
      return {
        ok: false,
        statusCode: 409,
        error: "Boarding pass already used",
        code: "ALREADY_USED",
      };
    }

    if (e.status !== "CALLED") {
      return {
        ok: false,
        statusCode: 409,
        error: `Passenger is not called yet (status: ${e.status})`,
        code: "NOT_CALLED",
      };
    }

    if (e.call_expires_at && new Date(e.call_expires_at).getTime() < Date.now()) {
      await tx
        .update(queueEntriesTable)
        .set({ status: "MISSED" })
        .where(eq(queueEntriesTable.id, e.id));

      return {
        ok: false,
        statusCode: 409,
        error: "Call window expired — passenger marked MISSED and must rejoin",
        code: "CALL_EXPIRED",
      };
    }

    let passengerName = e.guest_name || "Walk-up Passenger";
    let remainingBalance: number | null = null;
    let ticketsDeducted = 0;

    if (!e.paid_at_stand) {
      if (!e.user_id) {
        return {
          ok: false,
          statusCode: 402,
          error: "Walk-up passenger has not paid at stand",
          code: "UNPAID_WALKUP",
        };
      }

      // Lock user row to prevent concurrent boardings from overspending tickets
      const userLock = await tx.execute(
        sql`SELECT id, name FROM users WHERE id = ${e.user_id} FOR UPDATE`,
      );
      const lockedUser = userLock.rows[0] as { id: string; name: string } | undefined;
      if (lockedUser) passengerName = lockedUser.name;

      const balRes = await tx.execute(
        sql`SELECT coalesce(sum(delta), 0)::int AS balance FROM ticket_ledger WHERE user_id = ${e.user_id}`,
      );
      const currentBalance = Number((balRes.rows[0] as { balance: number })?.balance ?? 0);

      if (currentBalance < e.tickets_needed) {
        return {
          ok: false,
          statusCode: 402,
          error: `Not enough tickets: need ${e.tickets_needed}, has ${currentBalance}`,
          code: "INSUFFICIENT_TICKETS",
        };
      }

      await tx.insert(ticketLedgerTable).values({
        userId: e.user_id,
        delta: -e.tickets_needed,
        reason: "BOARDING",
        queueEntryId: e.id,
      });

      ticketsDeducted = e.tickets_needed;
      remainingBalance = currentBalance - e.tickets_needed;
    } else if (e.user_id) {
      const [u] = await tx
        .select({ name: usersTable.name })
        .from(usersTable)
        .where(eq(usersTable.id, e.user_id))
        .limit(1);
      if (u) passengerName = u.name;
    }

    const finalVehicleId = params.vehicleId ?? e.vehicle_id;
    let vehicleCode: string | null = null;
    if (finalVehicleId) {
      const [v] = await tx
        .select({ code: vehiclesTable.code })
        .from(vehiclesTable)
        .where(eq(vehiclesTable.id, finalVehicleId))
        .limit(1);
      vehicleCode = v?.code ?? null;
    }

    const now = new Date();
    await tx
      .update(queueEntriesTable)
      .set({
        status: "BOARDED",
        boardedAt: now,
        vehicleId: finalVehicleId,
      })
      .where(eq(queueEntriesTable.id, e.id));

    // Increment passengers_boarded on latest departure for this route
    const latestDep = await tx
      .select({ id: departuresTable.id })
      .from(departuresTable)
      .where(eq(departuresTable.routeId, e.route_id))
      .orderBy(desc(departuresTable.departedAt))
      .limit(1);

    if (latestDep[0]) {
      await tx.execute(
        sql`UPDATE departures SET passengers_boarded = passengers_boarded + 1 WHERE id = ${latestDep[0].id}`,
      );
    }

    await tx.insert(auditLogTable).values({
      actorId: params.actorId,
      action: "PASSENGER_BOARDED",
      entity: "queue_entry",
      entityId: e.id,
      reason: e.paid_at_stand
        ? `Boarded walk-up passenger (paid at stand) on ${route?.name}`
        : `Boarded passenger (-${ticketsDeducted} tickets) on ${route?.name}`,
      meta: {
        routeId: e.route_id,
        vehicleId: finalVehicleId,
        ticketsDeducted,
        boardCode: e.board_code,
      },
    });

    return {
      ok: true,
      data: {
        status: "BOARDED",
        passengerName,
        routeName: route?.name || `Route #${e.route_id}`,
        vehicleCode,
        ticketsDeducted,
        remainingBalance,
        paidAtStand: e.paid_at_stand,
        boardedAt: now.toISOString(),
        boardCode: e.board_code,
      },
    };
  });
}
