import { eq } from "drizzle-orm";
import { db, founderClaims } from "@workspace/db";

/**
 * Server-side Premium check. Premium purchases are simulated in the app, so
 * the only server-verifiable Premium source is the Founder Programme, which
 * grants 12 months of complimentary Premium from the claim date.
 */
export async function hasServerPremium(accountId: string): Promise<boolean> {
  const claim = await db.query.founderClaims.findFirst({
    where: eq(founderClaims.accountId, accountId),
  });
  if (!claim) return false;
  const expires = new Date(claim.claimedAt);
  expires.setFullYear(expires.getFullYear() + 1);
  return expires.getTime() > Date.now();
}
