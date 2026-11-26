import {
  Router,
  type IRouter,
  type RequestHandler,
} from "express";
import { clerkClient } from "@clerk/express";
import { and, eq, ne, notInArray, sql } from "drizzle-orm";
import {
  db,
  profiles,
  accounts,
  memberEmails,
  accountMembers,
  accountInvitations,
  founderClaims,
  type Profile as DbProfile,
} from "@workspace/db";
import { PutProfileBody, CheckUniquenessBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { toApiProfile } from "../lib/profile";
import { validateBusinessFields, isBusinessIdentityComplete } from "../lib/businessValidation";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { getObjectAclPolicy, setObjectAclPolicy } from "../lib/objectAcl";

const objectStorage = new ObjectStorageService();

// ── Dependency interfaces (for testability) ───────────────────────────────────

export interface AccountRouteDependencies {
  /** Resolve the Clerk primary email for a given clerkUserId; null if not available. */
  resolveClerkEmail(clerkUserId: string): Promise<string | null>;
  /** Find an existing profile row for this account. */
  findProfile(accountId: string): Promise<DbProfile | null>;
  /** Upsert profile and sync member emails atomically; throws on constraint violations. */
  saveProfile(
    values: Record<string, unknown>,
    emails: string[],
    accountId: string,
  ): Promise<DbProfile>;
  /** Whether this account has a founder claim. */
  hasFounderClaim(accountId: string): Promise<boolean>;
}

// ── Production implementations ────────────────────────────────────────────────

const databaseDependencies: AccountRouteDependencies = {
  async resolveClerkEmail(clerkUserId) {
    const user = await clerkClient.users.getUser(clerkUserId);
    return user.primaryEmailAddress?.emailAddress?.trim().toLowerCase() ?? null;
  },

  async findProfile(accountId) {
    return (
      (await db.query.profiles.findFirst({
        where: eq(profiles.accountId, accountId),
      })) ?? null
    );
  },

  async saveProfile(values, emails, accountId) {
    const { accountId: _accountId, ...updatable } = values as {
      accountId: string;
      [k: string]: unknown;
    };
    return db.transaction(async (tx) => {
      const [row] = await tx
        .insert(profiles)
        .values(values as typeof profiles.$inferInsert)
        .onConflictDoUpdate({
          target: profiles.accountId,
          set: updatable as Partial<typeof profiles.$inferInsert>,
        })
        .returning();

      const [activeMembers, pendingInvitations] = await Promise.all([
        tx.query.accountMembers.findMany({
          where: eq(accountMembers.accountId, accountId),
        }),
        tx.query.accountInvitations.findMany({
          where: and(
            eq(accountInvitations.accountId, accountId),
            eq(accountInvitations.status, "pending"),
          ),
        }),
      ]);
      const preservedEmails = [
        ...new Set([
          ...emails,
          ...activeMembers.map((member) => member.email.trim().toLowerCase()),
          ...pendingInvitations
            .filter((invite) => invite.expiresAt.getTime() > Date.now())
            .map((invite) => invite.email.trim().toLowerCase()),
        ]),
      ];

      if (preservedEmails.length > 0) {
        await tx
          .delete(memberEmails)
          .where(
            and(
              eq(memberEmails.accountId, accountId),
              notInArray(memberEmails.email, preservedEmails),
            ),
          );
        await tx
          .insert(memberEmails)
          .values(preservedEmails.map((email) => ({ accountId, email })))
          .onConflictDoNothing();
        const owned = await tx.query.memberEmails.findMany({
          where: eq(memberEmails.accountId, accountId),
        });
        const ownedSet = new Set(owned.map((r) => r.email));
        if (preservedEmails.some((e) => !ownedSet.has(e))) {
          throw Object.assign(new Error("member email conflict"), {
            code: "23505",
            constraint: "member_emails_email",
          });
        }
      } else {
        await tx.delete(memberEmails).where(eq(memberEmails.accountId, accountId));
      }
      return row;
    });
  },

  async hasFounderClaim(accountId) {
    return !!(await db.query.founderClaims.findFirst({
      where: eq(founderClaims.accountId, accountId),
      columns: { accountId: true },
    }));
  },
};

// ── Router factory ─────────────────────────────────────────────────────────────

export function createAccountRouter(
  deps: AccountRouteDependencies = databaseDependencies,
  authenticate: RequestHandler = requireAuth,
): IRouter {
  const router: IRouter = Router();

  router.get("/me", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    const [profile, isFounder] = await Promise.all([
      deps.findProfile(accountId),
      deps.hasFounderClaim(accountId),
    ]);

    res.json({
      accountId,
      hasProfile: !!profile,
      profile: profile ? toApiProfile(profile, true, isFounder) : null,
    });
  });

  router.put("/profile", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    const parsed = PutProfileBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile" });
      return;
    }
    const data = parsed.data;

    // ── Business verification logic ──────────────────────────────────────────
    // For business accounts, validate the four required fields independently of
    // premium. Verification status is field-based only.
    let businessVerified = false;
    if (data.accountType === "business") {
      const validation = validateBusinessFields({
        name: data.business?.name,
        registrationNumber: data.business?.registrationNumber,
        email: data.business?.email,
        phone: data.business?.phone,
      });
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }
      businessVerified = true;
    }

    // ── Immutability: load existing profile to check for lock ───────────────
    // Once a business profile is verified AND all four identity fields are
    // complete (pass validateBusinessFields), the core identity fields
    // (name, registrationNumber, email, phone) become immutable.
    //
    // Legacy rows with verified=true but missing/invalid fields are NOT locked;
    // they can still submit valid fields once and become properly verified.
    //
    // Additionally, transitioning account type away from a verified+complete
    // business is rejected outright — it cannot be used to bypass the lock.
    const existing = await deps.findProfile(accountId);

    const isExistingVerifiedCompleteBusiness =
      !!existing?.verified &&
      existing.accountType === "business" &&
      isBusinessIdentityComplete(existing);

    // Block account type transition away from a verified+complete business.
    if (
      isExistingVerifiedCompleteBusiness &&
      data.accountType !== "business"
    ) {
      res.status(409).json({
        error:
          "A verified business account cannot change its account type. Contact support if you need to convert this account.",
      });
      return;
    }

    // Locked core business fields (preserved from DB when already verified+complete)
    let lockedBusinessName: string | null = null;
    let lockedBusinessRegNum: string | null = null;
    let lockedBusinessEmail: string | null = null;
    let lockedBusinessPhone: string | null = null;

    if (isExistingVerifiedCompleteBusiness) {
      lockedBusinessName = existing!.businessName ?? null;
      lockedBusinessRegNum = existing!.businessRegistrationNumber ?? null;
      lockedBusinessEmail = existing!.businessEmail ?? null;
      lockedBusinessPhone = existing!.businessPhone ?? null;
    }

    const isLockedBusiness = isExistingVerifiedCompleteBusiness;

    const values = {
      accountId,
      accountType: data.accountType,
      name1: data.name1,
      name2: data.name2 ?? "",
      accountName: data.accountName ?? null,
      groupMembers: data.groupMembers ?? [],
      age1: data.age1 ?? null,
      age2: data.age2 ?? null,
      about: data.about ?? null,
      vibe: data.vibe ?? null,
      interests: data.interests ?? [],
      matchTypes: data.matchTypes ?? [],
      matchingInterests: data.matchingInterests ?? [],
      availability: data.availability ?? [],
      careers: data.careers ?? [],
      dateBudget: data.dateBudget ?? null,
      showDateBudget: data.showDateBudget ?? false,
      relationshipStatus: data.relationshipStatus ?? null,
      togetherSince: data.togetherSince ?? null,
      kids: data.kids ?? null,
      faith: data.faith ?? null,
      duoAnswers: data.duoAnswers ?? [],
      location: data.location ?? null,
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      profilePhoto: data.profilePhoto ?? null,
      coverPhoto: data.coverPhoto ?? null,
      gradientColors: data.gradientColors ?? [],
      // For verified businesses, lock core identity fields; otherwise use submitted values.
      businessName: isLockedBusiness
        ? lockedBusinessName
        : (data.business?.name ?? null),
      businessDescription: data.business?.description ?? null,
      businessIndustry: data.business?.industry ?? null,
      businessWebsite: data.business?.website ?? null,
      businessLogo: data.business?.logo ?? null,
      businessLocation: data.business?.location ?? null,
      businessRegistrationNumber: isLockedBusiness
        ? lockedBusinessRegNum
        : (data.business?.registrationNumber ?? null),
      businessEmail: isLockedBusiness
        ? lockedBusinessEmail
        : (data.business?.email ?? null),
      businessPhone: isLockedBusiness
        ? lockedBusinessPhone
        : (data.business?.phone ?? null),
      // Visibility flags are always editable
      showBusinessEmail: data.business?.showEmail ?? false,
      showBusinessPhone: data.business?.showPhone ?? false,
      businessLinks: data.business?.links ?? [],
      storyCovers: data.storyCovers ?? [],
      // Set verified=true when business fields pass validation; preserve existing verified for non-business.
      verified:
        data.accountType === "business"
          ? businessVerified
          : (existing?.verified ?? false),
      updatedAt: new Date(),
    };

    const emailSet = new Set(
      (data.memberEmails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean),
    );
    // The authenticated Clerk login email is the account's primary identity —
    // reserving it is MANDATORY, not best-effort: saving without it would
    // silently weaken the global email-uniqueness guarantee.
    if (req.clerkUserId) {
      try {
        const primary = await deps.resolveClerkEmail(req.clerkUserId);
        if (primary) emailSet.add(primary);
      } catch (err) {
        req.log?.error?.({ err }, "Could not resolve Clerk primary email");
        res.status(502).json({
          error: "Could not verify account identity — try again",
        });
        return;
      }
    }
    const emails = [...emailSet];

    // Validate & claim every referenced media object BEFORE persisting the
    // profile, so a foreign or missing reference can never be stored.
    const mediaPaths = [
      data.profilePhoto,
      data.coverPhoto,
      data.business?.logo,
      ...(data.storyCovers ?? []),
    ].filter(
      (u): u is string => typeof u === "string" && u.includes("/storage/objects/"),
    );
    for (const url of mediaPaths) {
      const objectPath = url.slice(url.indexOf("/objects/"));
      try {
        const file = await objectStorage.getObjectEntityFile(objectPath);
        const acl = await getObjectAclPolicy(file);
        if (acl && acl.owner !== accountId) {
          req.log?.warn?.({ objectPath }, "Rejecting reference to foreign object");
          res.status(403).json({ error: "Referenced media is not yours" });
          return;
        }
        await setObjectAclPolicy(file, { owner: accountId, visibility: "public" });
      } catch (err) {
        if (err instanceof ObjectNotFoundError) {
          res.status(400).json({
            error: "Referenced media upload not found — re-upload and try again",
          });
          return;
        }
        req.log?.error?.({ err, objectPath }, "Failed to validate media object");
        res.status(502).json({ error: "Could not verify uploaded media — retry" });
        return;
      }
    }

    let saved;
    try {
      saved = await deps.saveProfile(values, emails, accountId);
    } catch (err: unknown) {
      const e = err as { code?: string; constraint?: string };
      if (e?.code === "23505") {
        const emailConflict = (e.constraint ?? "").includes("email");
        res.status(409).json({
          error: emailConflict
            ? "Email already registered to another account"
            : "Account name already taken",
        });
        return;
      }
      throw err;
    }

    const isFounder = await deps.hasFounderClaim(accountId);
    res.json(toApiProfile(saved, true, isFounder));
  });

  router.post("/uniqueness/check", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    const parsed = CheckUniquenessBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }
    const { accountName, emails } = parsed.data;

    let accountNameTaken = false;
    if (accountName && accountName.trim()) {
      const existing = await db.query.profiles.findFirst({
        where: and(
          sql`lower(${profiles.accountName}) = ${accountName.trim().toLowerCase()}`,
          ne(profiles.accountType, "business"),
          ne(profiles.accountId, accountId),
        ),
      });
      accountNameTaken = !!existing;
    }

    const takenEmails: string[] = [];
    for (const raw of emails ?? []) {
      const email = raw.trim().toLowerCase();
      if (!email) continue;
      const owned = await db.query.memberEmails.findFirst({
        where: sql`lower(${memberEmails.email}) = ${email} and ${memberEmails.accountId} <> ${accountId}`,
      });
      const account = await db.query.accounts.findFirst({
        where: sql`lower(${accounts.email}) = ${email} and ${accounts.id} <> ${accountId}`,
      });
      if (owned || account) takenEmails.push(raw);
    }

    res.json({ accountNameTaken, takenEmails });
  });

  router.delete("/account", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    const clerkUserId = req.clerkUserId;

    const accountOwner = await db.query.accounts.findFirst({
      where: eq(accounts.id, accountId),
    });
    if (!accountOwner) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    if (accountOwner.clerkUserId !== clerkUserId) {
      const membership = await db.query.accountMembers.findFirst({
        where: and(
          eq(accountMembers.accountId, accountId),
          eq(accountMembers.clerkUserId, clerkUserId ?? ""),
        ),
      });
      if (!membership || !clerkUserId) {
        res.status(403).json({ error: "You are not a member of this account" });
        return;
      }
      try {
        await clerkClient.users.deleteUser(clerkUserId);
      } catch (err) {
        req.log?.error?.({ err, clerkUserId }, "Failed to delete member's sign-in identity");
        res.status(502).json({
          error: "Could not delete this sign-in. No account data was changed.",
        });
        return;
      }
      await db
        .delete(accountMembers)
        .where(eq(accountMembers.id, membership.id));
      res.json({ ok: true });
      return;
    }

    // Erase uploaded media FIRST — cascading DB rows alone would leave the
    // (publicly-ACL'd) objects readable at their stable URLs.
    const profile = await deps.findProfile(accountId);
    if (profile) {
      const mediaUrls = [
        profile.profilePhoto,
        profile.coverPhoto,
        profile.businessLogo,
        ...(profile.storyCovers ?? []),
      ].filter(
        (u): u is string => typeof u === "string" && u.includes("/objects/"),
      );
      for (const url of mediaUrls) {
        const objectPath = url.slice(url.indexOf("/objects/"));
        try {
          const file = await objectStorage.getObjectEntityFile(objectPath);
          const acl = await getObjectAclPolicy(file);
          if (acl && acl.owner !== accountId) continue;
          await file.delete();
        } catch (err) {
          if (err instanceof ObjectNotFoundError) continue;
          req.log?.error?.({ err, objectPath }, "Failed to erase media object");
          res.status(502).json({
            error: "Could not erase uploaded media — nothing was deleted, retry",
          });
          return;
        }
      }
    }

    await db.delete(accounts).where(eq(accounts.id, accountId));

    if (clerkUserId) {
      try {
        await clerkClient.users.deleteUser(clerkUserId);
      } catch (err) {
        req.log?.error?.({ err, clerkUserId }, "Failed to delete Clerk user");
        res.status(502).json({
          error: "Account data removed but sign-in identity not yet revoked — retry",
        });
        return;
      }
    }
    res.json({ ok: true });
  });

  return router;
}

export default createAccountRouter();
