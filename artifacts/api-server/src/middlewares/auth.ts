import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, accounts } from "@workspace/db";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      accountId?: string;
      clerkUserId?: string;
    }
  }
}

/**
 * Requires a signed-in Clerk user and lazily provisions a DuoDate account
 * (JIT) on first authenticated request. Attaches `req.accountId` and
 * `req.clerkUserId` for downstream handlers.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = getAuth(req);
    const clerkUserId =
      (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;

    if (!clerkUserId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    let account = await db.query.accounts.findFirst({
      where: eq(accounts.clerkUserId, clerkUserId),
    });

    if (!account) {
      const inserted = await db
        .insert(accounts)
        .values({ clerkUserId })
        .onConflictDoNothing({ target: accounts.clerkUserId })
        .returning();
      account =
        inserted[0] ??
        (await db.query.accounts.findFirst({
          where: eq(accounts.clerkUserId, clerkUserId),
        }));
    }

    if (!account) {
      res.status(500).json({ error: "Failed to provision account" });
      return;
    }

    req.accountId = account.id;
    req.clerkUserId = clerkUserId;
    next();
  } catch (err) {
    req.log?.error({ err }, "requireAuth failed");
    res.status(500).json({ error: "Authentication error" });
  }
}
