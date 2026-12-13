import { db, settingsTable, auditLogTable } from "@workspace/db";

export interface AppSettings {
  ticketPriceKobo: number;
  callWindowSeconds: number;
  defaultBusSeats: number;
  defaultTricycleSeats: number;
  operatorName: string;
  maxTicketsPerPurchase: number;
  tricycleFleetCount: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  ticketPriceKobo: 10000,
  callWindowSeconds: 300,
  defaultBusSeats: 40,
  defaultTricycleSeats: 4,
  operatorName: "Guesstimate",
  maxTicketsPerPurchase: 20,
  tricycleFleetCount: 10,
};

const KEY_MAP: Record<keyof AppSettings, string> = {
  ticketPriceKobo: "ticket_price_kobo",
  callWindowSeconds: "call_window_seconds",
  defaultBusSeats: "default_bus_seats",
  defaultTricycleSeats: "default_tricycle_seats",
  operatorName: "operator_name",
  maxTicketsPerPurchase: "max_tickets_per_purchase",
  tricycleFleetCount: "tricycle_fleet_count",
};

export async function getAppSettings(): Promise<AppSettings> {
  const rows = await db.select().from(settingsTable);
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const intOr = (key: string, fallback: number) => {
    const raw = map.get(key);
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  return {
    ticketPriceKobo: intOr("ticket_price_kobo", DEFAULT_SETTINGS.ticketPriceKobo),
    callWindowSeconds: intOr("call_window_seconds", DEFAULT_SETTINGS.callWindowSeconds),
    defaultBusSeats: intOr("default_bus_seats", DEFAULT_SETTINGS.defaultBusSeats),
    defaultTricycleSeats: intOr("default_tricycle_seats", DEFAULT_SETTINGS.defaultTricycleSeats),
    operatorName: map.get("operator_name") || DEFAULT_SETTINGS.operatorName,
    maxTicketsPerPurchase: intOr("max_tickets_per_purchase", DEFAULT_SETTINGS.maxTicketsPerPurchase),
    tricycleFleetCount: intOr("tricycle_fleet_count", DEFAULT_SETTINGS.tricycleFleetCount),
  };
}

export async function updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  for (const [prop, dbKey] of Object.entries(KEY_MAP) as [keyof AppSettings, string][]) {
    const val = patch[prop];
    if (val !== undefined) {
      await db
        .insert(settingsTable)
        .values({ key: dbKey, value: String(val) })
        .onConflictDoUpdate({
          target: settingsTable.key,
          set: { value: String(val) },
        });
    }
  }
  return getAppSettings();
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  reason?: string | null;
  meta?: Record<string, unknown> | null;
}) {
  await db.insert(auditLogTable).values({
    actorId: params.actorId ?? null,
    action: params.action,
    entity: params.entity,
    entityId: params.entityId,
    reason: params.reason ?? null,
    meta: params.meta ?? null,
  });
}
