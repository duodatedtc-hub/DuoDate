import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, profiles } from "@workspace/db";
import { PutProfileBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { toApiProfile } from "../lib/profile";

const router: IRouter = Router();

router.get("/me", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.accountId, accountId),
  });

  res.json({
    accountId,
    hasProfile: !!profile,
    profile: profile ? toApiProfile(profile, true) : null,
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
    updatedAt: new Date(),
  };

  const { accountId: _accountId, ...updatable } = values;
  const [saved] = await db
    .insert(profiles)
    .values(values)
    .onConflictDoUpdate({
      target: profiles.accountId,
      set: updatable,
    })
    .returning();

  res.json(toApiProfile(saved, true));
});

export default router;
