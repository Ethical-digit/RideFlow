const TZ = "Africa/Lagos";

export function ngn(naira: number): string {
  return "₦" + new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(naira);
}

export function fmtTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(iso));
}

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}

export function errMsg(e: unknown, fallback = "Something went wrong. Please try again."): string {
  if (!e) return fallback;
  const anyE = e as { data?: unknown; message?: string; status?: number };
  const d = anyE.data as { error?: string } | null | undefined;
  if (d && typeof d === "object" && typeof d.error === "string") return d.error;
  if (anyE.status === 0 || anyE.message?.includes("Failed to fetch")) return "Network is weak or offline. Check your connection and retry.";
  if (anyE.message && anyE.message.length < 140 && !anyE.message.includes("{")) return anyE.message;
  return fallback;
}

export function roleHome(role?: string): string {
  switch (role) {
    case "ADMIN": return "/admin/dashboard";
    case "DISPATCHER": return "/staff/dispatch";
    case "CONDUCTOR": return "/staff/scan";
    case "STUDENT": return "/home";
    default: return "/";
  }
}

export function etaText(eta?: { available: boolean; minMin?: number | null; maxMin?: number | null }): string {
  if (!eta || !eta.available || eta.minMin == null || eta.maxMin == null) return "Estimate unavailable";
  return `about ${eta.minMin}–${eta.maxMin} min`;
}
