import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, paymentsTable } from "@workspace/db";
import { InitiatePaymentBody, MockCompletePaymentBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { getAppSettings } from "../lib/settings";
import {
  getPaymentMode,
  newReference,
  getAppBaseUrl,
  initiateNovacCheckout,
  verifyNovacCheckout,
  isAllowedWebhookIp,
} from "../lib/novac";
import { creditOnce, getStudentWalletData, getWalletBalance } from "../lib/wallet";

const router: IRouter = Router();

function formatPayment(p: typeof paymentsTable.$inferSelect) {
  return {
    id: p.id,
    reference: p.reference,
    tickets: p.tickets,
    amountKobo: p.amountKobo,
    amountNaira: Math.round(p.amountKobo / 100),
    status: p.status,
    provider: p.provider,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/wallet", requireAuth, async (req, res) => {
  const [settings, wallet] = await Promise.all([
    getAppSettings(),
    getStudentWalletData(req.user!.id),
  ]);

  return res.json({
    balance: wallet.balance,
    ticketPriceKobo: settings.ticketPriceKobo,
    ticketPriceNaira: Math.round(settings.ticketPriceKobo / 100),
    ledger: wallet.ledger.map((l) => ({
      id: l.id,
      delta: l.delta,
      reason: l.reason,
      paymentId: l.paymentId,
      queueEntryId: l.queueEntryId,
      createdAt: l.createdAt.toISOString(),
    })),
    payments: wallet.payments.map(formatPayment),
  });
});

router.post("/payments/initiate", requireAuth, async (req, res) => {
  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid ticket count" });
  }

  const settings = await getAppSettings();
  const tickets = parsed.data.tickets;
  if (tickets < 1 || tickets > settings.maxTicketsPerPurchase) {
    return res.status(400).json({
      error: `Choose between 1 and ${settings.maxTicketsPerPurchase} tickets`,
    });
  }

  const amountKobo = tickets * settings.ticketPriceKobo;
  const amountNaira = Math.round(amountKobo / 100);
  const reference = newReference();
  const mode = getPaymentMode();
  const baseUrl = getAppBaseUrl(req);

  await db.insert(paymentsTable).values({
    userId: req.user!.id,
    reference,
    tickets,
    amountKobo,
    status: "PENDING",
    provider: mode === "mock" ? "MOCK" : "NOVAC",
  });

  if (mode === "mock") {
    return res.json({
      paymentRedirectUrl: `/payment/mock?reference=${encodeURIComponent(reference)}`,
      reference,
      amountNaira,
      tickets,
      mode: "mock",
    });
  }

  try {
    const parts = req.user!.name.trim().split(/\s+/);
    const firstName = parts[0] || "Student";
    const lastName = parts.slice(1).join(" ") || "Student";

    const initiated = await initiateNovacCheckout({
      reference,
      amountNaira,
      email: req.user!.email,
      firstName,
      lastName,
      phone: req.user!.phone || undefined,
      redirectUrl: `${baseUrl}/api/payments/callback`,
      description: `OAU RideFlow — ${tickets} campus transport ticket${tickets > 1 ? "s" : ""}`,
      meta: {
        userId: req.user!.id,
        tickets,
        amountKobo,
      },
    });

    return res.json({
      paymentRedirectUrl: initiated.paymentRedirectUrl,
      reference,
      amountNaira,
      tickets,
      mode: "novac",
    });
  } catch (err: any) {
    req.log.error({ err, reference }, "Failed to initiate NOVAC checkout");
    await db
      .update(paymentsTable)
      .set({ status: "FAILED", providerPayload: { error: err?.message || "Initiate failed" } })
      .where(eq(paymentsTable.reference, reference));
    return res.status(502).json({
      error: err?.message || "Could not start NOVAC checkout. Please try again.",
    });
  }
});

// Browser redirect callback from NOVAC — NEVER trust query status alone, ALWAYS verify server-side
router.get("/payments/callback", async (req, res) => {
  const reference =
    (req.query.reference as string) ||
    (req.query.transactionReference as string) ||
    (req.query.tx_ref as string) ||
    "";

  if (!reference) {
    return res.redirect("/payment/return?error=missing_reference");
  }

  try {
    const [payment] = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.reference, reference))
      .limit(1);

    if (payment && payment.provider === "NOVAC" && payment.status === "PENDING") {
      const verified = await verifyNovacCheckout(reference);
      await creditOnce(reference, verified, "CALLBACK");
    }
  } catch (err) {
    req.log.error({ err, reference }, "Error verifying payment on callback");
  }

  return res.redirect(`/payment/return?reference=${encodeURIComponent(reference)}`);
});

router.get("/payments/:reference/status", requireAuth, async (req, res) => {
  const reference = String(req.params.reference || "");
  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.reference, reference))
    .limit(1);

  if (!payment || (payment.userId !== req.user!.id && req.user!.role !== "ADMIN")) {
    return res.status(404).json({ error: "Payment not found" });
  }

  if (payment.status === "PENDING" && payment.provider === "NOVAC" && getPaymentMode() === "novac") {
    try {
      const verified = await verifyNovacCheckout(reference);
      await creditOnce(reference, verified, "STATUS_POLL");
    } catch (err) {
      req.log.warn({ err, reference }, "Re-verification attempt on status poll did not complete");
    }
  }

  const [updated] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.id, payment.id))
    .limit(1);

  const walletBalance = await getWalletBalance(payment.userId);

  return res.json({
    payment: formatPayment(updated || payment),
    walletBalance,
  });
});

router.post("/payments/mock-complete", requireAuth, async (req, res) => {
  if (getPaymentMode() !== "mock") {
    return res.status(400).json({ error: "Mock payments are disabled when NOVAC mode is active" });
  }

  const parsed = MockCompletePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid mock payment payload" });
  }

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.reference, parsed.data.reference))
    .limit(1);

  if (!payment || payment.userId !== req.user!.id) {
    return res.status(404).json({ error: "Payment not found" });
  }

  await creditOnce(
    payment.reference,
    {
      status: parsed.data.outcome,
      amount: Math.round(payment.amountKobo / 100),
      currency: "NGN",
      transactionReference: payment.reference,
      raw: { mock: true, outcome: parsed.data.outcome },
    },
    "MOCK",
  );

  const [updated] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.id, payment.id))
    .limit(1);

  const walletBalance = await getWalletBalance(payment.userId);
  return res.json({
    payment: formatPayment(updated || payment),
    walletBalance,
  });
});

// Inbound NOVAC webhook: allow-list IP, verify with NOVAC API, creditOnce, ALWAYS return 200
router.post("/novac/webhook", async (req, res) => {
  if (!isAllowedWebhookIp(req)) {
    req.log.warn({ ip: req.ip, xff: req.headers["x-forwarded-for"] }, "Blocked webhook IP");
    return res.status(403).json({ error: "Webhook source IP not allowed" });
  }

  try {
    const reference =
      req.body?.data?.transactionReference ||
      req.body?.transactionReference ||
      req.body?.data?.reference;

    if (reference && typeof reference === "string") {
      const [payment] = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.reference, reference))
        .limit(1);

      if (payment && payment.provider === "NOVAC") {
        const verified = await verifyNovacCheckout(reference);
        await creditOnce(reference, verified, "WEBHOOK");
      }
    }
  } catch (err) {
    req.log.error({ err }, "Error processing NOVAC webhook (returning 200 per NOVAC spec)");
  }

  return res.status(200).json({ received: true });
});

export default router;
