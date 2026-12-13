import {
  pgTable,
  uuid,
  text,
  serial,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("STUDENT"), // STUDENT | DISPATCHER | CONDUCTOR | ADMIN
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const settingsTable = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const stopsTable = pgTable("stops", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  qrSecret: text("qr_secret").notNull(),
  active: boolean("active").notNull().default(true),
});

export const routesTable = pgTable("routes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  fromStopId: integer("from_stop_id")
    .notNull()
    .references(() => stopsTable.id),
  toName: text("to_name").notNull(),
  ticketsRequired: integer("tickets_required").notNull(),
  mode: text("mode").notNull().default("BUS"), // BUS | TRICYCLE
  active: boolean("active").notNull().default(true),
});

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  mode: text("mode").notNull().default("BUS"), // BUS | TRICYCLE
  seats: integer("seats").notNull(),
  active: boolean("active").notNull().default(true),
});

export const paymentsTable = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  reference: text("reference").notNull().unique(),
  tickets: integer("tickets").notNull(),
  amountKobo: integer("amount_kobo").notNull(),
  status: text("status").notNull().default("PENDING"), // PENDING | SUCCESS | FAILED | ABANDONED
  provider: text("provider").notNull().default("NOVAC"),
  providerPayload: jsonb("provider_payload"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const queueEntriesTable = pgTable(
  "queue_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => usersTable.id),
    guestName: text("guest_name"),
    guestPhone: text("guest_phone"),
    routeId: integer("route_id")
      .notNull()
      .references(() => routesTable.id),
    partySize: integer("party_size").notNull().default(1),
    ticketsNeeded: integer("tickets_needed").notNull(),
    status: text("status").notNull().default("WAITING_REMOTE"), // WAITING_REMOTE | PRESENT | CALLED | BOARDED | MISSED | CANCELLED
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
    checkInAt: timestamp("check_in_at", { withTimezone: true }),
    checkInMethod: text("check_in_method"), // QR | MANUAL | WALKUP
    checkInLat: doublePrecision("check_in_lat"),
    checkInLng: doublePrecision("check_in_lng"),
    checkInDistanceM: doublePrecision("check_in_distance_m"),
    calledAt: timestamp("called_at", { withTimezone: true }),
    callExpiresAt: timestamp("call_expires_at", { withTimezone: true }),
    boardedAt: timestamp("boarded_at", { withTimezone: true }),
    vehicleId: integer("vehicle_id").references(() => vehiclesTable.id),
    boardCode: text("board_code").notNull().unique(),
    boardToken: text("board_token").notNull().unique(),
    paidAtStand: boolean("paid_at_stand").notNull().default(false),
  },
  (table) => [
    uniqueIndex("queue_entries_one_active_per_user")
      .on(table.userId)
      .where(sql`status IN ('WAITING_REMOTE', 'PRESENT', 'CALLED') AND user_id IS NOT NULL`),
    index("queue_entries_route_status_checkin_idx").on(
      table.routeId,
      table.status,
      table.checkInAt,
    ),
  ],
);

export const ticketLedgerTable = pgTable("ticket_ledger", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(), // PURCHASE | BOARDING | ADJUSTMENT
  paymentId: uuid("payment_id")
    .unique()
    .references(() => paymentsTable.id),
  queueEntryId: uuid("queue_entry_id")
    .unique()
    .references(() => queueEntriesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const departuresTable = pgTable("departures", {
  id: serial("id").primaryKey(),
  routeId: integer("route_id")
    .notNull()
    .references(() => routesTable.id),
  vehicleId: integer("vehicle_id")
    .notNull()
    .references(() => vehiclesTable.id),
  stopId: integer("stop_id")
    .notNull()
    .references(() => stopsTable.id),
  seatsOffered: integer("seats_offered").notNull(),
  passengersBoarded: integer("passengers_boarded").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  departedAt: timestamp("departed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogTable = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  actorId: uuid("actor_id").references(() => usersTable.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  reason: text("reason"),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
