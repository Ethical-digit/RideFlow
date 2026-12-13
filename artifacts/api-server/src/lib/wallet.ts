import { sql, eq, desc } from "drizzle-orm";
import { db, paymentsTable, ticketLedgerTable, auditLogTable } from "@workspace/db";
import type { VerifiedNovacTransaction } from "./novac";

export async function getWalletBalance(userId: string): Promise<number> {
  const [row] = await db
    .select({
      balance: sql<number>`coalesce(sum(${ticketLedgerTable.delta}), 0)::int`,
    })
    .from(ticketLedgerTable)
    .where(eq(ticketLedgerTable.userId, userId));
  return Number(row?.balance ?? 0);
}

export async function creditOnce(
  reference: string,
  verified: VerifiedNovacTransaction,
  source: "CALLBACK" | "WEBHOOK" | "STATUS_POLL" | "MOCK" = "CALLBACK",
): Promise<{
  alreadyCredited: boolean;
  status: string;
  paymentId: string;
  userId: string;
  tickets: number;
}> {
  return db.transaction(async (tx) => {
    // Row lock so concurrent callback + webhook serialize cleanly
    const lockResult = await tx.execute(
      sql`SELECT id, user_id, reference, tickets, amount_kobo, status, provider FROM payments WHERE reference = ${reference} FOR UPDATE`,
    );
    const p = lockResult.rows[0] as
      | {
          id: string;
          user_id: string;
          reference: string;
          tickets: number;
          amount_kobo: number;
          status: string;
          provider: string;
        }
      | undefined;

    if (!p) {
      throw new Error("Unknown payment reference");
    }

    if (p.status === "SUCCESS") {
      return {
        alreadyCredited: true,
        status: "SUCCESS",
        paymentId: p.id,
        userId: p.user_id,
        tickets: p.tickets,
      };
    }

    const vStatus = verified.status.toLowerCase();
    if (vStatus !== "successful") {
      const mappedStatus =
        vStatus === "failed"
          ? "FAILED"
          : vStatus === "abandoned"
            ? "ABANDONED"
            : "PENDING";

      if (mappedStatus !== p.status) {
        await tx
          .update(paymentsTable)
          .set({
            status: mappedStatus,
            providerPayload: verified.raw,
          })
          .where(eq(paymentsTable.id, p.id));
      }

      return {
        alreadyCredited: false,
        status: mappedStatus,
        paymentId: p.id,
        userId: p.user_id,
        tickets: p.tickets,
      };
    }

    // Verified amount must match expected amount in kobo (NOVAC amount is in Naira)
    const verifiedKobo = Math.round(Number(verified.amount) * 100);
    if (verifiedKobo !== p.amount_kobo) {
      await tx
        .update(paymentsTable)
        .set({
          status: "FAILED",
          providerPayload: verified.raw,
        })
        .where(eq(paymentsTable.id, p.id));

      await tx.insert(auditLogTable).values({
        actorId: p.user_id,
        action: "AMOUNT_MISMATCH",
        entity: "payment",
        entityId: p.id,
        reason: `Expected ${p.amount_kobo} kobo, NOVAC verified ${verifiedKobo} kobo`,
        meta: { reference, expectedKobo: p.amount_kobo, verifiedKobo, source },
      });

      return {
        alreadyCredited: false,
        status: "FAILED",
        paymentId: p.id,
        userId: p.user_id,
        tickets: p.tickets,
      };
    }

    await tx
      .update(paymentsTable)
      .set({
        status: "SUCCESS",
        verifiedAt: new Date(),
        providerPayload: verified.raw,
      })
      .where(eq(paymentsTable.id, p.id));

    // payment_id UNIQUE constraint guarantees a second insert can never succeed
    await tx.insert(ticketLedgerTable).values({
      userId: p.user_id,
      delta: p.tickets,
      reason: "PURCHASE",
      paymentId: p.id,
    });

    await tx.insert(auditLogTable).values({
      actorId: p.user_id,
      action: "PAYMENT_CREDITED",
      entity: "payment",
      entityId: p.id,
      reason: `Credited +${p.tickets} ticket(s) via ${source}`,
      meta: { reference, tickets: p.tickets, amountKobo: p.amount_kobo, source },
    });

    return {
      alreadyCredited: false,
      status: "SUCCESS",
      paymentId: p.id,
      userId: p.user_id,
      tickets: p.tickets,
    };
  });
}

export async function getStudentWalletData(userId: string) {
  const [balance, ledger, payments] = await Promise.all([
    getWalletBalance(userId),
    db
      .select()
      .from(ticketLedgerTable)
      .where(eq(ticketLedgerTable.userId, userId))
      .orderBy(desc(ticketLedgerTable.createdAt))
      .limit(20),
    db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.userId, userId))
      .orderBy(desc(paymentsTable.createdAt))
      .limit(20),
  ]);

  return { balance, ledger, payments };
}
