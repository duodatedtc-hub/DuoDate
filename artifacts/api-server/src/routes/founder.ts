import {
  Router,
  type IRouter,
  type RequestHandler,
} from "express";
import { eq, sql } from "drizzle-orm";
import {
  accounts,
  db,
  founderClaims,
  memberEmails,
  profiles,
} from "@workspace/db";
import { AttestFounderEligibilityBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import {
  adultAttestationFailure,
  founderEligibilityFailure,
  hasFounderCapacity,
  resolveFounderProgrammeStatus,
} from "../lib/founderPolicy";

type FounderStatus = ReturnType<typeof resolveFounderProgrammeStatus>;

export interface FounderRouteDependencies {
  getStatus(accountId: string): Promise<FounderStatus>;
  hasClaim(accountId: string): Promise<boolean>;
  getEligibility(accountId: string): Promise<{
    termsAcceptedAt: Date | null;
    adultAttestedAt: Date | null;
    name1: string | null;
    hasReservedIdentityEmail: boolean;
  }>;
  recordAttestation(accountId: string): Promise<void>;
  allocateClaim(accountId: string): Promise<void>;
}

const databaseDependencies: FounderRouteDependencies = {
  async getStatus(accountId) {
    const [claim, [{ count }]] = await Promise.all([
      db.query.founderClaims.findFirst({
        where: eq(founderClaims.accountId, accountId),
      }),
      db.select({ count: sql<number>`count(*)::int` }).from(founderClaims),
    ]);
    return resolveFounderProgrammeStatus({
      totalClaims: count,
      claimNumber: claim?.number ?? null,
    });
  },

  async hasClaim(accountId) {
    return !!(await db.query.founderClaims.findFirst({
      where: eq(founderClaims.accountId, accountId),
      columns: { accountId: true },
    }));
  },

  async getEligibility(accountId) {
    const [account, profile, identityEmail] = await Promise.all([
      db.query.accounts.findFirst({
        where: eq(accounts.id, accountId),
        columns: { founderTermsAcceptedAt: true, adultAttestedAt: true },
      }),
      db.query.profiles.findFirst({
        where: eq(profiles.accountId, accountId),
        columns: { name1: true },
      }),
      db.query.memberEmails.findFirst({
        where: eq(memberEmails.accountId, accountId),
        columns: { id: true },
      }),
    ]);
    return {
      termsAcceptedAt: account?.founderTermsAcceptedAt ?? null,
      adultAttestedAt: account?.adultAttestedAt ?? null,
      name1: profile?.name1 ?? null,
      hasReservedIdentityEmail: !!identityEmail,
    };
  },

  async recordAttestation(accountId) {
    await db
      .update(accounts)
      .set({
        founderTermsAcceptedAt: sql`coalesce(${accounts.founderTermsAcceptedAt}, now())`,
        adultAttestedAt: sql`coalesce(${accounts.adultAttestedAt}, now())`,
      })
      .where(eq(accounts.id, accountId));
  },

  async allocateClaim(accountId) {
    await db.transaction(async (tx) => {
      // Serialize allocation across API instances, then re-check idempotency.
      await tx.execute(sql`select pg_advisory_xact_lock(500247)`);

      const [claimedInsideLock] = await tx
        .select({ accountId: founderClaims.accountId })
        .from(founderClaims)
        .where(eq(founderClaims.accountId, accountId))
        .limit(1);
      if (claimedInsideLock) return;

      const [{ max }] = await tx
        .select({ max: sql<number>`coalesce(max(${founderClaims.number}), 0)::int` })
        .from(founderClaims);
      if (!hasFounderCapacity(max)) return;

      await tx.insert(founderClaims).values({ accountId, number: max + 1 });
    });
  },
};

export function createFounderRouter(
  dependencies: FounderRouteDependencies = databaseDependencies,
  authenticate: RequestHandler = requireAuth,
): IRouter {
  const router: IRouter = Router();

  router.get("/founder/status", authenticate, async (req, res) => {
    res.json(await dependencies.getStatus(req.accountId!));
  });

  router.post("/founder/attest", authenticate, async (req, res) => {
    const parsed = AttestFounderEligibilityBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid founder eligibility attestation" });
      return;
    }
    const attestationFailure = adultAttestationFailure(
      parsed.data.dateOfBirth,
    );
    if (attestationFailure === "invalid_date") {
      res.status(400).json({ error: "Enter a valid date of birth" });
      return;
    }
    if (attestationFailure === "underage") {
      res.status(403).json({ error: "Founder accounts must be held by an adult" });
      return;
    }

    await dependencies.recordAttestation(req.accountId!);
    res.json({ ok: true });
  });

  router.post("/founder/claim", authenticate, async (req, res) => {
    const accountId = req.accountId!;
    if (await dependencies.hasClaim(accountId)) {
      res.json(await dependencies.getStatus(accountId));
      return;
    }

    const eligibility = await dependencies.getEligibility(accountId);
    const failure = founderEligibilityFailure({
      termsAcceptedAt: eligibility.termsAcceptedAt,
      adultAttestedAt: eligibility.adultAttestedAt,
      name1: eligibility.name1,
      hasReservedIdentityEmail: eligibility.hasReservedIdentityEmail,
    });
    if (failure) {
      const messages = {
        terms: "Accept the Founder Programme terms before claiming a spot",
        adult: "Complete the adult date-of-birth attestation before claiming a spot",
        profile: "Complete your profile before claiming a founder spot",
        identity: "Verify your account email before claiming a founder spot",
      } as const;
      res.status(403).json({ error: messages[failure] });
      return;
    }

    await dependencies.allocateClaim(accountId);
    res.json(await dependencies.getStatus(accountId));
  });

  return router;
}

export default createFounderRouter();
