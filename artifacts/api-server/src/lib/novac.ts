import crypto from "crypto";
import type { Request } from "express";
import { logger } from "./logger";

const NOVAC_BASE = (process.env.NOVAC_BASE_URL || "https://api.novacpayment.com").replace(
  /\/$/,
  "",
);

export function getPaymentMode(): "novac" | "mock" {
  const configured = (process.env.PAYMENT_MODE || "").toLowerCase();
  if (configured === "mock") return "mock";
  if (!process.env.NOVAC_PUBLIC_KEY || !process.env.NOVAC_SECRET_KEY) {
    return "mock";
  }
  return "novac";
}

export function newReference(): string {
  // 16-50 chars, unique: RF + 13-digit ms + 12 hex = 27 chars
  return "RF" + Date.now() + crypto.randomBytes(6).toString("hex");
}

export function getAppBaseUrl(req?: Request): string {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/$/, "");
  }
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`.replace(/\/$/, "");
  }
  if (req) {
    const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0] || req.protocol || "https";
    const host = (req.headers["x-forwarded-host"] as string)?.split(",")[0] || req.get("host");
    if (host) {
      return `${proto}://${host}`.replace(/\/$/, "");
    }
  }
  return "http://localhost:80";
}

async function fetchNovacWithAuthFallback(
  url: string,
  init: RequestInit,
  primaryKey: string,
  fallbackKey?: string,
): Promise<{ res: Response; json: Record<string, any> }> {
  const authVariants = [
    `Bearer ${primaryKey}`,
    primaryKey,
    ...(fallbackKey ? [`Bearer ${fallbackKey}`, fallbackKey] : []),
  ];

  let lastRes: Response | null = null;
  let lastJson: Record<string, any> = {};

  for (const authHeader of authVariants) {
    const res = await fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        Authorization: authHeader,
      },
    });
    const text = await res.text();
    let json: Record<string, any> = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    lastRes = res;
    lastJson = json;
    if (res.status !== 401 && res.status !== 403) {
      return { res, json };
    }
    logger.warn(
      { url, status: res.status },
      "NOVAC auth variant returned 401/403, trying next auth header format",
    );
  }

  return { res: lastRes!, json: lastJson };
}

export interface InitiateCheckoutParams {
  reference: string;
  amountNaira: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  redirectUrl: string;
  description: string;
  meta?: Record<string, unknown>;
}

export async function initiateNovacCheckout(params: InitiateCheckoutParams): Promise<{
  paymentRedirectUrl: string;
  transactionReference: string;
  raw: Record<string, any>;
}> {
  const publicKey = process.env.NOVAC_PUBLIC_KEY;
  const secretKey = process.env.NOVAC_SECRET_KEY;
  if (!publicKey) {
    throw new Error("NOVAC_PUBLIC_KEY is not configured");
  }

  const body = {
    transactionReference: params.reference,
    amount: params.amountNaira,
    currency: "NGN",
    redirectUrl: params.redirectUrl,
    metaData: JSON.stringify(params.meta || {}),
    allowedPaymentOptions: "CARD,PWBT,USSD",
    checkoutCustomerData: {
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
      phoneNumber: params.phone || "",
    },
    checkoutCustomizationData: {
      paymentDescription: params.description,
      checkoutModalTitle: "OAU RideFlow",
    },
  };

  const { res, json } = await fetchNovacWithAuthFallback(
    `${NOVAC_BASE}/api/v1/initiate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    publicKey,
    secretKey,
  );

  if (!res.ok || !json?.status || !json?.data?.paymentRedirectUrl) {
    logger.error({ status: res.status, message: json?.message }, "NOVAC initiate failed");
    throw new Error(json?.message || `NOVAC checkout initiation failed (${res.status})`);
  }

  return {
    paymentRedirectUrl: json.data.paymentRedirectUrl,
    transactionReference: json.data.transactionReference || params.reference,
    raw: json,
  };
}

export interface VerifiedNovacTransaction {
  status: "pending" | "successful" | "failed" | "abandoned" | string;
  amount: number;
  chargedAmount?: number;
  currency?: string;
  transactionReference: string;
  raw: Record<string, any>;
}

export async function verifyNovacCheckout(reference: string): Promise<VerifiedNovacTransaction> {
  const secretKey = process.env.NOVAC_SECRET_KEY;
  const publicKey = process.env.NOVAC_PUBLIC_KEY;
  if (!secretKey) {
    throw new Error("NOVAC_SECRET_KEY is not configured");
  }

  const { res, json } = await fetchNovacWithAuthFallback(
    `${NOVAC_BASE}/api/v1/checkout/${encodeURIComponent(reference)}/verify`,
    {
      method: "GET",
    },
    secretKey,
    publicKey,
  );

  if (!res.ok || !json?.data) {
    logger.error({ reference, status: res.status, message: json?.message }, "NOVAC verify failed");
    throw new Error(json?.message || `NOVAC verify failed (${res.status})`);
  }

  let normalizedStatus = String(json.data.status || "pending").toLowerCase();

  // NOVAC test sandbox quirk: an initiated-but-unpaid checkout can return
  // status="successful" with empty channel="" and redirectUrl ending in status=pending.
  if (
    normalizedStatus === "successful" &&
    !String(json.data.channel || "").trim() &&
    String(json.data.redirectUrl || "").toLowerCase().includes("status=pending")
  ) {
    normalizedStatus = "pending";
  }

  return {
    status: normalizedStatus,
    amount: Number(json.data.amount ?? 0),
    chargedAmount: json.data.chargedAmount !== undefined ? Number(json.data.chargedAmount) : undefined,
    currency: json.data.currency,
    transactionReference: json.data.transactionReference || reference,
    raw: json.data,
  };
}

export function isAllowedWebhookIp(req: Request): boolean {
  if (process.env.ALLOW_ANY_WEBHOOK_IP === "true") {
    return true;
  }
  const allowList = (process.env.NOVAC_WEBHOOK_IPS || "18.233.137.110")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const forwarded = req.headers["x-forwarded-for"];
  const candidates: string[] = [];
  if (typeof forwarded === "string") {
    candidates.push(...forwarded.split(",").map((s) => s.trim()));
  } else if (Array.isArray(forwarded)) {
    candidates.push(...forwarded.map((s) => s.trim()));
  }
  if (req.ip) candidates.push(req.ip);
  if (req.socket?.remoteAddress) candidates.push(req.socket.remoteAddress);

  const normalized = candidates.map((ip) => ip.replace(/^::ffff:/, ""));
  return normalized.some((ip) => allowList.includes(ip));
}
