import type { Request, Response, NextFunction } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { and, eq, gt } from "drizzle-orm";
import {
  db,
  accounts,
  accountMembers,
  accountInvitations,
  memberEmails,
  profiles,
} from "@workspace/db";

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
      const membership = await db.query.accountMembers.findFirst({
        where: eq(accountMembers.clerkUserId, clerkUserId),
      });
      if (membership) {
        account = await db.query.accounts.findFirst({
          where: eq(accounts.id, membership.accountId),
        });
      }
    }

    if (!account) {
      const user = await clerkClient.users.getUser(clerkUserId);
      const publicMetadata = user.publicMetadata as Record<string, unknown>;
      const invitationId =
        typeof publicMetadata.duodateInvitationId === "string"
          ? publicMetadata.duodateInvitationId
          : null;

      if (invitationId) {
        const invitation = await db.query.accountInvitations.findFirst({
          where: eq(accountInvitations.id, invitationId),
        });
        const primaryEmail = user.primaryEmailAddress;
        const verifiedEmail =
          primaryEmail?.verification?.status === "verified"
            ? primaryEmail.emailAddress.trim().toLowerCase()
            : "";
        const metadataAccountId =
          typeof publicMetadata.duodateAccountId === "string"
            ? publicMetadata.duodateAccountId
            : "";

        if (
          !invitation ||
          invitation.status !== "pending" ||
          invitation.accountId !== metadataAccountId ||
          invitation.email.trim().toLowerCase() !== verifiedEmail ||
          invitation.expiresAt.getTime() <= Date.now()
        ) {
          if (invitation?.status === "pending" && invitation.expiresAt.getTime() <= Date.now()) {
            await db.transaction(async (tx) => {
              await tx
                .update(accountInvitations)
                .set({ status: "expired" })
                .where(
                  and(
                    eq(accountInvitations.id, invitation.id),
                    eq(accountInvitations.status, "pending"),
                  ),
                );
              await tx
                .delete(memberEmails)
                .where(
                  and(
                    eq(memberEmails.accountId, invitation.accountId),
                    eq(memberEmails.email, invitation.email),
                  ),
                );
            });
          }
          res.status(403).json({ error: "This DuoDate invitation is invalid or has expired" });
          return;
        }

        await db.transaction(async (tx) => {
          const currentInvitation = await tx.query.accountInvitations.findFirst({
            where: and(
              eq(accountInvitations.id, invitation.id),
              eq(accountInvitations.status, "pending"),
              gt(accountInvitations.expiresAt, new Date()),
            ),
          });
          if (!currentInvitation) {
            throw new Error("Invitation is no longer active");
          }

          await tx
            .insert(accountMembers)
            .values({
              accountId: invitation.accountId,
              clerkUserId,
              email: verifiedEmail,
              name: invitation.name,
            })
            .onConflictDoNothing({ target: accountMembers.clerkUserId });

          const membership = await tx.query.accountMembers.findFirst({
            where: eq(accountMembers.clerkUserId, clerkUserId),
          });
          if (!membership || membership.accountId !== invitation.accountId) {
            throw new Error("This login is already linked to another DuoDate account");
          }

          await tx
            .update(accountInvitations)
            .set({ status: "accepted", acceptedAt: new Date() })
            .where(eq(accountInvitations.id, invitation.id));
          await tx
            .update(profiles)
            .set({ name2: invitation.name, updatedAt: new Date() })
            .where(
              and(
                eq(profiles.accountId, invitation.accountId),
                eq(profiles.name2, ""),
              ),
            );
        });

        account = await db.query.accounts.findFirst({
          where: eq(accounts.id, invitation.accountId),
        });
      } else {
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
