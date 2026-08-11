import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, founderClaims } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

/**
 * The founder programme is capped. The mobile app seeds its local display
 * counter at 247, so the server counter is offset by the same seed to keep
 * the user-visible number consistent: displayed count = SEED + real claims.
 */
export const FOUNDER_CAP = 500;
export const FOUNDER_SEED = 247;

async function founderStatus(accountId: string) {
  const [claim, [{ count }]] = await Promise.all([
    db.query.founderClaims.findFirst({
      where: eq(founderClaims.accountId, accountId),
    }),
    db.select({ count: sql<number>`count(*)::int` }).from(founderClaims),
  ]);
  const displayed = Math.min(FOUNDER_SEED + count, FOUNDER_CAP);
  return {
    count: displayed,
    cap: FOUNDER_CAP,
    closed: displayed >= FOUNDER_CAP,
    claimed: !!claim,
    number: claim ? FOUNDER_SEED + claim.number : null,
  };
}

router.get("/founder/status", requireAuth, async (req, res) => {
  res.json(await founderStatus(req.accountId!));
});

router.post("/founder/claim", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  // Idempotent: an existing claim is returned unchanged.
  const existing = await db.query.founderClaims.findFirst({
    where: eq(founderClaims.accountId, accountId),
  });
  if (!existing) {
    // Claim the next number transactionally; the unique index on `number`
    // makes concurrent claims race-safe (loser retries once).
    for (let attempt = 0; attempt < 3; attempt++) {
      const [{ max }] = await db
        .select({ max: sql<number>`coalesce(max(${founderClaims.number}), 0)::int` })
        .from(founderClaims);
      if (FOUNDER_SEED + max >= FOUNDER_CAP) break;
      try {
        await db
          .insert(founderClaims)
          .values({ accountId, number: max + 1 })
          .onConflictDoNothing({ target: founderClaims.accountId });
        break;
      } catch (_) {
        // number collision under concurrency — retry with a fresh max
      }
    }
  }
  res.json(await founderStatus(accountId));
});

export default router;
