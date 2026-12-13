import crypto from "crypto";
import { count } from "drizzle-orm";
import {
  db,
  usersTable,
  stopsTable,
  routesTable,
  vehiclesTable,
  departuresTable,
} from "@workspace/db";
import { hashPassword } from "./auth";
import { DEFAULT_SETTINGS, updateAppSettings } from "./settings";
import { logger } from "./logger";

export async function seedDatabaseIfEmpty(): Promise<void> {
  const [{ value: userCount }] = await db.select({ value: count() }).from(usersTable);
  const [{ value: stopCount }] = await db.select({ value: count() }).from(stopsTable);

  if (userCount > 0 && stopCount > 0) {
    return;
  }

  logger.info("Seeding OAU RideFlow sample data and demo accounts...");

  // 1. Default settings
  await updateAppSettings(DEFAULT_SETTINGS);

  // 2. Demo accounts (PDF 3 Section 7)
  if (userCount === 0) {
    const [adminHash, dispatchHash, conductorHash, studentHash] = await Promise.all([
      hashPassword("Admin123!"),
      hashPassword("Dispatch123!"),
      hashPassword("Conductor123!"),
      hashPassword("Student123!"),
    ]);

    await db
      .insert(usersTable)
      .values([
        {
          name: "Guesstimate Admin",
          email: "admin@rideflow.test",
          phone: "08030000001",
          passwordHash: adminHash,
          role: "ADMIN",
        },
        {
          name: "Main Gate Marshal",
          email: "dispatch@rideflow.test",
          phone: "08030000002",
          passwordHash: dispatchHash,
          role: "DISPATCHER",
        },
        {
          name: "Campus Bus Conductor",
          email: "conductor@rideflow.test",
          phone: "08030000003",
          passwordHash: conductorHash,
          role: "CONDUCTOR",
        },
        {
          name: "Adebayo Tunde",
          email: "student1@rideflow.test",
          phone: "08031110001",
          passwordHash: studentHash,
          role: "STUDENT",
        },
        {
          name: "Chidinma Okafor",
          email: "student2@rideflow.test",
          phone: "08031110002",
          passwordHash: studentHash,
          role: "STUDENT",
        },
        {
          name: "Ibrahim Musa",
          email: "student3@rideflow.test",
          phone: "08031110003",
          passwordHash: studentHash,
          role: "STUDENT",
        },
      ])
      .onConflictDoNothing();
  }

  // 3. Sample stops (OAU Ile-Ife approximate coordinates)
  let stops = await db.select().from(stopsTable);
  if (stops.length === 0) {
    stops = await db
      .insert(stopsTable)
      .values([
        {
          code: "MAINGATE",
          name: "Main Gate",
          lat: 7.5177,
          lng: 4.5284,
          qrSecret: crypto.randomBytes(24).toString("hex"),
          active: true,
        },
        {
          code: "MAYFAIR",
          name: "Mayfair",
          lat: 7.4986,
          lng: 4.5364,
          qrSecret: crypto.randomBytes(24).toString("hex"),
          active: true,
        },
        {
          code: "SUB",
          name: "Student Union Building",
          lat: 7.5194,
          lng: 4.5218,
          qrSecret: crypto.randomBytes(24).toString("hex"),
          active: true,
        },
        {
          code: "FACULTY",
          name: "Faculty Cluster Stand",
          lat: 7.5212,
          lng: 4.5236,
          qrSecret: crypto.randomBytes(24).toString("hex"),
          active: true,
        },
      ])
      .returning();
  }

  const stopByCode = new Map(stops.map((s) => [s.code, s]));

  // 4. Sample routes
  let routes = await db.select().from(routesTable);
  if (routes.length === 0) {
    const mainGate = stopByCode.get("MAINGATE")!;
    const mayfair = stopByCode.get("MAYFAIR")!;
    const sub = stopByCode.get("SUB")!;

    routes = await db
      .insert(routesTable)
      .values([
        {
          name: "Main Gate → Student Union Building",
          fromStopId: mainGate.id,
          toName: "Student Union Building",
          ticketsRequired: 1,
          mode: "BUS",
          active: true,
        },
        {
          name: "Main Gate → Faculty Cluster",
          fromStopId: mainGate.id,
          toName: "Faculty Cluster",
          ticketsRequired: 2,
          mode: "BUS",
          active: true,
        },
        {
          name: "Main Gate → Hall of Residence Zone",
          fromStopId: mainGate.id,
          toName: "Hall of Residence Zone",
          ticketsRequired: 3,
          mode: "BUS",
          active: true,
        },
        {
          name: "Mayfair → Main Gate",
          fromStopId: mayfair.id,
          toName: "Main Gate",
          ticketsRequired: 1,
          mode: "BUS",
          active: true,
        },
        {
          name: "Mayfair → Student Union Building",
          fromStopId: mayfair.id,
          toName: "Student Union Building",
          ticketsRequired: 2,
          mode: "BUS",
          active: true,
        },
        {
          name: "SUB → Hall of Residence Zone",
          fromStopId: sub.id,
          toName: "Hall of Residence Zone",
          ticketsRequired: 2,
          mode: "BUS",
          active: true,
        },
        {
          name: "Main Gate → SUB (Tricycle Express)",
          fromStopId: mainGate.id,
          toName: "Student Union Building",
          ticketsRequired: 1,
          mode: "TRICYCLE",
          active: true,
        },
      ])
      .returning();
  }

  // 5. Sample vehicles (BUS-01..BUS-10, TRI-01..TRI-05)
  let vehicles = await db.select().from(vehiclesTable);
  if (vehicles.length === 0) {
    const busValues = Array.from({ length: 10 }, (_, i) => ({
      code: `BUS-${String(i + 1).padStart(2, "0")}`,
      mode: "BUS",
      seats: 40,
      active: true,
    }));
    const triValues = Array.from({ length: 5 }, (_, i) => ({
      code: `TRI-${String(i + 1).padStart(2, "0")}`,
      mode: "TRICYCLE",
      seats: 4,
      active: true,
    }));
    vehicles = await db.insert(vehiclesTable).values([...busValues, ...triValues]).returning();
  }

  // 6. Seed historical demo departures over the last 3 hours so wait-time ranges & dashboard work immediately
  const [{ value: depCount }] = await db.select({ value: count() }).from(departuresTable);
  if (depCount === 0 && routes.length > 0 && vehicles.length > 0) {
    const now = Date.now();
    const buses = vehicles.filter((v) => v.mode === "BUS");
    const tris = vehicles.filter((v) => v.mode === "TRICYCLE");
    const demoDepartures: Array<typeof departuresTable.$inferInsert> = [];

    // Seed 4 recent departures across top 4 busy routes (16 rows over last 2.5h)
    const busyRoutes = routes.slice(0, 4);
    for (let rIdx = 0; rIdx < busyRoutes.length; rIdx++) {
      const route = busyRoutes[rIdx]!;
      const pool = route.mode === "TRICYCLE" ? tris : buses;
      const intervals = [140, 105, 68, 32, 12]; // minutes ago
      for (let i = 0; i < intervals.length; i++) {
        const vehicle = pool[(rIdx + i) % pool.length]!;
        demoDepartures.push({
          routeId: route.id,
          vehicleId: vehicle.id,
          stopId: route.fromStopId,
          seatsOffered: vehicle.seats,
          passengersBoarded: Math.min(vehicle.seats, Math.round(vehicle.seats * (0.65 + (i % 3) * 0.1))),
          isDemo: true,
          departedAt: new Date(now - intervals[i]! * 60 * 1000),
        });
      }
    }

    await db.insert(departuresTable).values(demoDepartures);
  }

  logger.info("OAU RideFlow seed completed.");
}
