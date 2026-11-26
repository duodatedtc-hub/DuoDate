import { randomUUID } from "node:crypto";
import { Router, type IRouter, type RequestHandler } from "express";
import { clerkClient } from "@clerk/express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  accounts,
  accountInvitations,
  accountMembers,
  db,
  memberEmails,
  profiles,
} from "@workspace/db";
import {
  SendSecondPersonInvitationBody,
  type AccountMembersResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const INVITATION_DAYS = 7;
const INVITATION_REDIRECT_URL = "mobile:///accept-invite";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

async function getOwnerAccount(accountId: string, clerkUserId: string) {
  const account = await db.query.accounts.findFirst({
    where: eq(accounts.id, accountId),
  });
  return account?.clerkUserId === clerkUserId ? account : null;
}

async function readMembers(
  accountId: string,
  requesterClerkUserId: string,
): Promise<AccountMembersResponse> {
  const account = await db.query.accounts.findFirst({
    where: eq(accounts.id, accountId),
  });
  if (!account) throw new Error("Account not found");
  const [profile, joinedMembers, ownerUser, requesterUser] = await Promise.all([
      db.query.profiles.findFirst({ where: eq(profiles.accountId, accountId) }),
      db.query.accountMembers.findMany({
        where: eq(accountMembers.accountId, accountId),
        orderBy: [accountMembers.joinedAt],
      }),
      clerkClient.users.getUser(account.clerkUserId ?? requesterClerkUserId),
      clerkClient.users.getUser(requesterClerkUserId),
    ]);

  const canManageInvitations = account.clerkUserId === requesterClerkUserId;
  const latestInvitation = canManageInvitations
    ? await db.query.accountInvitations.findFirst({
        where: eq(accountInvitations.accountId, accountId),
        orderBy: [desc(accountInvitations.createdAt)],
      })
    : undefined;
  const requesterEmail = normalizeEmail(
    requesterUser.primaryEmailAddress?.emailAddress ??
      requesterUser.emailAddresses[0]?.emailAddress ??
      "",
  );
  const members: AccountMembersResponse["members"] = [
    {
      name: profile?.name1?.trim() || ownerUser.firstName?.trim() || "You",
      email: canManageInvitations
        ? ownerUser.primaryEmailAddress?.emailAddress ??
          ownerUser.emailAddresses[0]?.emailAddress ??
          account.email ??
          ""
        : "",
      role: "owner",
    },
    ...joinedMembers.map((member) => ({
      name: member.name,
      email:
        canManageInvitations || normalizeEmail(member.email) === requesterEmail
          ? member.email
          : "",
      role: "member" as const,
    })),
  ];

  let invitation: AccountMembersResponse["invitation"] = null;
  if (latestInvitation) {
    const expired =
      latestInvitation.status === "pending" &&
      latestInvitation.expiresAt.getTime() <= Date.now();
    invitation = {
      name: latestInvitation.name,
      email: latestInvitation.email,
      status: expired ? "expired" : (latestInvitation.status as NonNullable<
        AccountMembersResponse["invitation"]
      >["status"]),
      expiresAt: latestInvitation.expiresAt,
    };
  }

  return { members, invitation, canManageInvitations };
}

export function createInvitationRouter(
  authenticate: RequestHandler = requireAuth,
): IRouter {
  const router: IRouter = Router();

  router.get("/account/members", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    const clerkUserId = req.clerkUserId!;
    if (!(await db.query.accounts.findFirst({ where: eq(accounts.id, accountId) }))) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    res.json(await readMembers(accountId, clerkUserId));
  });

  router.post("/account/invitations", authenticate, async (req, res) => {
    const parsed = SendSecondPersonInvitationBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a valid name and email address" });
      return;
    }

    const accountId = req.accountId!;
    const clerkUserId = req.clerkUserId!;
    const owner = await getOwnerAccount(accountId, clerkUserId);
    if (!owner) {
      res.status(403).json({ error: "Only the account owner can invite a second person" });
      return;
    }

    const profile = await db.query.profiles.findFirst({
      where: eq(profiles.accountId, accountId),
    });
    if (!profile || !["couple", "friends"].includes(profile.accountType)) {
      res.status(409).json({ error: "Invitations are available for Couple and Duo profiles" });
      return;
    }

    const name = parsed.data.name.trim();
    const email = normalizeEmail(parsed.data.email);
    const existingMember = await db.query.accountMembers.findFirst({
      where: eq(accountMembers.accountId, accountId),
    });
    if (existingMember) {
      res.status(409).json({ error: "A second person has already joined this profile" });
      return;
    }

    const ownerUser = await clerkClient.users.getUser(clerkUserId);
    const ownerEmail = normalizeEmail(
      ownerUser.primaryEmailAddress?.emailAddress ??
        ownerUser.emailAddresses[0]?.emailAddress ??
        "",
    );
    if (email === ownerEmail) {
      res.status(400).json({ error: "Use a different email address for the invitation" });
      return;
    }

    const existingReservation = await db.query.memberEmails.findFirst({
      where: sql`lower(${memberEmails.email}) = ${email}`,
    });
    if (existingReservation && existingReservation.accountId !== accountId) {
      res.status(409).json({ error: "That email is already linked to another DuoDate account" });
      return;
    }

    const existingAccount = await db.query.accounts.findFirst({
      where: sql`lower(${accounts.email}) = ${email}`,
    });
    if (existingAccount && existingAccount.id !== accountId) {
      res.status(409).json({ error: "That email is already linked to another DuoDate account" });
      return;
    }

    const previous = await db.query.accountInvitations.findFirst({
      where: and(
        eq(accountInvitations.accountId, accountId),
        sql`lower(${accountInvitations.email}) = ${email}`,
        eq(accountInvitations.status, "pending"),
      ),
      orderBy: [desc(accountInvitations.createdAt)],
    });
    if (previous && previous.expiresAt.getTime() > Date.now()) {
      if (!previous.clerkInvitationId) {
        res.status(409).json({ error: "This invitation is still being sent. Try again shortly." });
        return;
      }
      try {
        await clerkClient.invitations.revokeInvitation(previous.clerkInvitationId);
      } catch (err) {
        req.log?.error?.({ err }, "Could not replace the previous DuoDate invitation");
        res.status(502).json({ error: "Could not resend the invitation. Please try again." });
        return;
      }
      await db
        .update(accountInvitations)
        .set({ status: "revoked" })
        .where(eq(accountInvitations.id, previous.id));
    } else if (previous) {
      await db
        .update(accountInvitations)
        .set({ status: "expired" })
        .where(eq(accountInvitations.id, previous.id));
    }

    const id = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + INVITATION_DAYS * 24 * 60 * 60 * 1000);
    const reservationWasAlreadyOwned =
      existingReservation?.accountId === accountId;

    try {
      await db.transaction(async (tx) => {
        if (!existingReservation) {
          await tx.insert(memberEmails).values({ accountId, email });
        }
        await tx.insert(accountInvitations).values({
          id,
          accountId,
          invitedByClerkUserId: clerkUserId,
          email,
          name,
          status: "pending",
          expiresAt,
        });
      });
    } catch (err) {
      const dbErr = err as { code?: string };
      if (dbErr.code === "23505") {
        res.status(409).json({ error: "An invitation for that email is already active" });
        return;
      }
      throw err;
    }

    try {
      const clerkInvitation = await clerkClient.invitations.createInvitation({
        emailAddress: email,
        expiresInDays: INVITATION_DAYS,
        ignoreExisting: false,
        notify: true,
        redirectUrl: INVITATION_REDIRECT_URL,
        publicMetadata: {
          duodateInvitationId: id,
          duodateAccountId: accountId,
        },
      });
      await db
        .update(accountInvitations)
        .set({ clerkInvitationId: clerkInvitation.id })
        .where(eq(accountInvitations.id, id));
    } catch (err) {
      req.log?.error?.({ err }, "Could not send the DuoDate invitation");
      await db
        .update(accountInvitations)
        .set({ status: "failed" })
        .where(eq(accountInvitations.id, id));
      if (!reservationWasAlreadyOwned) {
        await db
          .delete(memberEmails)
          .where(and(eq(memberEmails.accountId, accountId), eq(memberEmails.email, email)));
      }
      res.status(502).json({ error: "The invitation email could not be sent. Please try again." });
      return;
    }

    res.json(await readMembers(accountId, clerkUserId));
  });

  return router;
}

export default createInvitationRouter();
