import { Router, type IRouter } from "express";
import { clerkClient } from "@clerk/express";
import { and, eq, ne, notInArray, sql } from "drizzle-orm";
import { db, profiles, accounts, memberEmails, founderClaims } from "@workspace/db";
import { PutProfileBody, CheckUniquenessBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { toApiProfile } from "../lib/profile";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { getObjectAclPolicy, setObjectAclPolicy } from "../lib/objectAcl";

const objectStorage = new ObjectStorageService();

const router: IRouter = Router();

router.get("/me", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [profile, founderClaim] = await Promise.all([
    db.query.profiles.findFirst({
      where: eq(profiles.accountId, accountId),
    }),
    db.query.founderClaims.findFirst({
      where: eq(founderClaims.accountId, accountId),
      columns: { accountId: true },
    }),
  ]);

  res.json({
    accountId,
    hasProfile: !!profile,
    profile: profile ? toApiProfile(profile, true, !!founderClaim) : null,
  });
});

router.put("/profile", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = PutProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid profile" });
    return;
  }
  const data = parsed.data;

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
    businessName: data.business?.name ?? null,
    businessDescription: data.business?.description ?? null,
    businessIndustry: data.business?.industry ?? null,
    businessWebsite: data.business?.website ?? null,
    businessLogo: data.business?.logo ?? null,
    businessLocation: data.business?.location ?? null,
    businessRegistrationNumber: data.business?.registrationNumber ?? null,
    businessEmail: data.business?.email ?? null,
    businessPhone: data.business?.phone ?? null,
    businessLinks: data.business?.links ?? [],
    storyCovers: data.storyCovers ?? [],
    updatedAt: new Date(),
  };

  const { accountId: _accountId, ...updatable } = values;
  const emailSet = new Set(
    (data.memberEmails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean),
  );
  // The authenticated Clerk login email is the account's primary identity —
  // reserving it is MANDATORY, not best-effort: saving without it would
  // silently weaken the global email-uniqueness guarantee.
  if (req.clerkUserId) {
    try {
      const clerkUser = await clerkClient.users.getUser(req.clerkUserId);
      const primary = clerkUser.primaryEmailAddress?.emailAddress
        ?.trim()
        .toLowerCase();
      if (primary) emailSet.add(primary);
    } catch (err) {
      req.log.error({ err }, "Could not resolve Clerk primary email");
      res.status(502).json({
        error: "Could not verify account identity — try again",
      });
      return;
    }
  }
  const emails = [...emailSet];

  // Validate & claim every referenced media object BEFORE persisting the
  // profile, so a foreign or missing reference can never be stored. Upload
  // paths are unguessable UUIDs minted for the authenticated uploader; the
  // first profile save referencing an object claims ownership and makes it
  // public (profile media is public-by-design; unreferenced uploads stay
  // unservable). Objects owned by ANOTHER account are rejected outright.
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
      const existing = await getObjectAclPolicy(file);
      if (existing && existing.owner !== accountId) {
        req.log.warn({ objectPath }, "Rejecting reference to foreign object");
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
      req.log.error({ err, objectPath }, "Failed to validate media object");
      res.status(502).json({ error: "Could not verify uploaded media — retry" });
      return;
    }
  }

  let saved;
  try {
    // Profile upsert + member-email reservation are one atomic unit: if any
    // submitted email is already reserved by ANOTHER account, the whole save
    // rolls back and the client gets a 409 — the reservation is authoritative,
    // not advisory (/uniqueness/check is just the friendly pre-check).
    saved = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(profiles)
        .values(values)
        .onConflictDoUpdate({
          target: profiles.accountId,
          set: updatable,
        })
        .returning();

      // Sync this account's reservations to exactly the submitted list.
      if (emails.length > 0) {
        await tx
          .delete(memberEmails)
          .where(
            and(
              eq(memberEmails.accountId, accountId),
              notInArray(memberEmails.email, emails),
            ),
          );
        await tx
          .insert(memberEmails)
          .values(emails.map((email) => ({ accountId, email })))
          // Targetless: the unique index is an EXPRESSION index on
          // lower(email), which a column conflict target cannot match.
          // Re-submitting our own reservations is skipped; rows owned by
          // another account are skipped too and caught by the check below.
          .onConflictDoNothing();
        // onConflictDoNothing would silently skip emails reserved by another
        // account — verify every submitted email now belongs to us.
        const owned = await tx.query.memberEmails.findMany({
          where: eq(memberEmails.accountId, accountId),
        });
        const ownedSet = new Set(owned.map((r) => r.email));
        if (emails.some((e) => !ownedSet.has(e))) {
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

  const founderClaim = await db.query.founderClaims.findFirst({
    where: eq(founderClaims.accountId, accountId),
    columns: { accountId: true },
  });
  res.json(toApiProfile(saved, true, !!founderClaim));
});

router.post("/uniqueness/check", requireAuth, async (req, res) => {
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

router.delete("/account", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const clerkUserId = req.clerkUserId;

  // Erase uploaded media FIRST — cascading DB rows alone would leave the
  // (publicly-ACL'd) objects readable at their stable URLs after we told the
  // user everything was permanently deleted. A failure aborts before any DB
  // or identity deletion, so the still-authenticated user can simply retry.
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.accountId, accountId),
  });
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
        // Only delete objects this account actually owns.
        const acl = await getObjectAclPolicy(file);
        if (acl && acl.owner !== accountId) continue;
        await file.delete();
      } catch (err) {
        if (err instanceof ObjectNotFoundError) continue; // already gone
        req.log.error({ err, objectPath }, "Failed to erase media object");
        res.status(502).json({
          error: "Could not erase uploaded media — nothing was deleted, retry",
        });
        return;
      }
    }
  }

  // Delete application data next (single atomic statement — all dependent
  // tables cascade from accounts), THEN revoke the Clerk identity. If the
  // Clerk step fails we return an error so the client keeps local state and
  // the still-valid session lets the user simply retry: the DB delete is an
  // idempotent no-op and the Clerk delete runs again. Deleting Clerk first
  // would risk stranding data with no way to reauthenticate and retry.
  await db.delete(accounts).where(eq(accounts.id, accountId));

  if (clerkUserId) {
    try {
      await clerkClient.users.deleteUser(clerkUserId);
    } catch (err) {
      req.log.error({ err, clerkUserId }, "Failed to delete Clerk user");
      res.status(502).json({
        error: "Account data removed but sign-in identity not yet revoked — retry",
      });
      return;
    }
  }
  res.json({ ok: true });
});

export default router;
