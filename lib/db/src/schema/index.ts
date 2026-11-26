import { randomUUID } from "node:crypto";
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => randomUUID());

// ── Accounts ─────────────────────────────────────────────────────────
// One row per signed-in user (couple/duo/group/business). Linked to the
// Clerk user via clerkUserId. Seeded demo accounts have a null clerkUserId.
export const accounts = pgTable("accounts", {
  id: id(),
  clerkUserId: text("clerk_user_id").unique(),
  email: text("email"),
  founderTermsAcceptedAt: timestamp("founder_terms_accepted_at", {
    withTimezone: true,
  }),
  adultAttestedAt: timestamp("adult_attested_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Member emails ────────────────────────────────────────────────────
// Every member email attached to an account (couple partner, group members).
// Globally unique so no email can belong to two DuoDate accounts.
export const memberEmails = pgTable(
  "member_emails",
  {
    id: id(),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("member_emails_email_unique").on(sql`lower(${t.email})`)],
);

// ── Individual logins for a shared profile ──────────────────────────
// The account owner remains on accounts.clerkUserId. Invited people get
// independent Clerk identities mapped here to the same shared account.
export const accountMembers = pgTable(
  "account_members",
  {
    id: id(),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    clerkUserId: text("clerk_user_id").notNull().unique(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("account_members_email_unique").on(sql`lower(${t.email})`),
  ],
);

// The Clerk invitation ID and server-owned metadata bind acceptance to this
// exact profile. Email addresses are also reserved in member_emails while
// pending, preventing duplicate invitations across accounts.
export const accountInvitations = pgTable(
  "account_invitations",
  {
    id: id(),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    invitedByClerkUserId: text("invited_by_clerk_user_id").notNull(),
    clerkInvitationId: text("clerk_invitation_id").unique(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("account_invitations_pending_email_unique")
      .on(sql`lower(${t.email})`)
      .where(sql`${t.status} = 'pending'`),
  ],
);

// ── Founder Programme ────────────────────────────────────────────────
// One row per founder claim. `number` is the founder's position (1-based)
// and is globally unique so the cap can be enforced transactionally.
export const founderClaims = pgTable(
  "founder_claims",
  {
    id: id(),
    accountId: text("account_id")
      .notNull()
      .unique()
      .references(() => accounts.id, { onDelete: "cascade" }),
    number: integer("number").notNull().unique(),
    claimedAt: timestamp("claimed_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

// ── Catalogs ─────────────────────────────────────────────────────────
export const vibes = pgTable("vibes", {
  id: id(),
  label: text("label").notNull().unique(),
});

export const interests = pgTable("interests", {
  id: id(),
  label: text("label").notNull().unique(),
});

// ── Profiles ─────────────────────────────────────────────────────────
// 1:1 with accounts. Holds the public-facing couple/group/business profile.
export const profiles = pgTable("profiles", {
  id: id(),
  accountId: text("account_id")
    .notNull()
    .unique()
    .references(() => accounts.id, { onDelete: "cascade" }),
  accountType: text("account_type").notNull().default("couple"),
  name1: text("name1").notNull().default(""),
  name2: text("name2").notNull().default(""),
  accountName: text("account_name"),
  groupMembers: text("group_members").array().notNull().default([]),
  age1: integer("age1"),
  age2: integer("age2"),
  about: text("about"),
  vibe: text("vibe"),
  interests: text("interests").array().notNull().default([]),
  matchTypes: text("match_types").array().notNull().default([]),
  matchingInterests: text("matching_interests").array().notNull().default([]),
  availability: text("availability").array().notNull().default([]),
  careers: text("careers").array().notNull().default([]),
  dateBudget: text("date_budget"),
  showDateBudget: boolean("show_date_budget").notNull().default(false),
  relationshipStatus: text("relationship_status"),
  togetherSince: text("together_since"),
  kids: text("kids"),
  faith: text("faith"),
  duoAnswers: text("duo_answers").array().notNull().default([]),
  location: text("location"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  profilePhoto: text("profile_photo"),
  coverPhoto: text("cover_photo"),
  gradientColors: text("gradient_colors").array().notNull().default([]),
  verified: boolean("verified").notNull().default(false),
  coupleLevel: integer("couple_level").notNull().default(1),
  // Business-specific fields (flattened; only used when accountType === "business")
  businessName: text("business_name"),
  businessDescription: text("business_description"),
  businessIndustry: text("business_industry"),
  businessWebsite: text("business_website"),
  businessLogo: text("business_logo"),
  businessLocation: text("business_location"),
  businessRegistrationNumber: text("business_registration_number"),
  businessEmail: text("business_email"),
  businessPhone: text("business_phone"),
  showBusinessEmail: boolean("show_business_email").notNull().default(false),
  showBusinessPhone: boolean("show_business_phone").notNull().default(false),
  // Multi-link list for business accounts: [{ type, url }, ...]
  businessLinks: jsonb("business_links").notNull().default([]),
  // Two image URIs picked from the duo's own posts, shown as the story ring.
  storyCovers: text("story_covers").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
},
(t) => [
  // Couple/duo/group display names are globally unique (business exempt).
  uniqueIndex("profiles_account_name_unique")
    .on(sql`lower(${t.accountName})`)
    .where(sql`${t.accountName} is not null and ${t.accountType} <> 'business'`),
]);

// ── Likes / Passes ───────────────────────────────────────────────────
export const likes = pgTable(
  "likes",
  {
    id: id(),
    fromAccountId: text("from_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    toAccountId: text("to_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("likes_from_to_unique").on(t.fromAccountId, t.toAccountId)],
);

export const passes = pgTable(
  "passes",
  {
    id: id(),
    fromAccountId: text("from_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    toAccountId: text("to_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("passes_from_to_unique").on(t.fromAccountId, t.toAccountId)],
);

// ── Matches ──────────────────────────────────────────────────────────
// Stored once per pair with accountAId < accountBId to keep it canonical.
export const matches = pgTable(
  "matches",
  {
    id: id(),
    accountAId: text("account_a_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    accountBId: text("account_b_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("matches_pair_unique").on(t.accountAId, t.accountBId)],
);

// ── Follows ──────────────────────────────────────────────────────────
export const follows = pgTable(
  "follows",
  {
    id: id(),
    followerId: text("follower_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    followingId: text("following_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("follows_pair_unique").on(t.followerId, t.followingId)],
);

// ── Posts ────────────────────────────────────────────────────────────
// User-generated feed/profile posts. `media` is an ordered array of
// { url, kind, trimStart?, trimEnd?, speed?, muted?, coverTime?, altText? }.
export const posts = pgTable("posts", {
  id: id(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  caption: text("caption").notNull().default(""),
  location: text("location"),
  media: jsonb("media").notNull().default([]),
  mentions: jsonb("mentions").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Stories ──────────────────────────────────────────────────────────
// 24h ephemeral segments. Either media-backed (mediaUrl/mediaKind) or a
// branded quote card (card jsonb). Expiry is enforced server-side via
// `expiresAt` in every query; expired rows are pruned opportunistically.
export const stories = pgTable("stories", {
  id: id(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  mediaUrl: text("media_url"),
  mediaKind: text("media_kind"),
  // Intrinsic media dimensions so every device can derive the right fit box.
  mediaWidth: integer("media_width"),
  mediaHeight: integer("media_height"),
  card: jsonb("card"),
  caption: text("caption"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

// ── Post comments ────────────────────────────────────────────────────
export const postComments = pgTable("post_comments", {
  id: id(),
  postId: text("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Post reactions (likes / saves / shares) ──────────────────────────
export const postReactions = pgTable(
  "post_reactions",
  {
    id: id(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // 'like' | 'save' | 'share'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("post_reactions_unique").on(t.postId, t.accountId, t.kind)],
);

// ── Vibes (one active vibe per sender→target pair) ───────────────────
export const vibeSends = pgTable(
  "vibe_sends",
  {
    id: id(),
    fromAccountId: text("from_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    toAccountId: text("to_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    vibeId: text("vibe_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("vibe_sends_pair_unique").on(t.fromAccountId, t.toAccountId)],
);

// ── Blocks ───────────────────────────────────────────────────────────
// Blocking is enforced in BOTH directions in every content query.
export const blocks = pgTable(
  "blocks",
  {
    id: id(),
    blockerId: text("blocker_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("blocks_pair_unique").on(t.blockerId, t.blockedId)],
);

// ── Audience restrictions ────────────────────────────────────────────
// Owner-controlled, one-way visibility rules. The restricted account may
// still appear to the owner; these rows only limit what the restricted viewer
// can fetch from the owner for the selected content scope.
export const audienceRestrictions = pgTable(
  "audience_restrictions",
  {
    id: id(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    restrictedAccountId: text("restricted_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    scope: text("scope").notNull(), // 'post' | 'story' | 'profile'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("audience_restrictions_owner_viewer_scope_unique").on(
      t.ownerId,
      t.restrictedAccountId,
      t.scope,
    ),
  ],
);

// ── Chat messages ────────────────────────────────────────────────────
// Direct messages between two accounts. Conversations are derived from
// distinct peers; `readAt` set when the recipient marks the thread read.
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: id(),
    fromAccountId: text("from_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    toAccountId: text("to_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    // Client-generated idempotency key: retries of the same optimistic send
    // must not create duplicate rows (unique per sender when present).
    clientId: text("client_id"),
    text: text("text").notNull().default(""),
    kind: text("kind"), // collab-request | product-share | product-request | shared-content
    meta: jsonb("meta"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("chat_messages_sender_client_unique")
      .on(t.fromAccountId, t.clientId)
      .where(sql`${t.clientId} is not null`),
  ],
);

// ── Activity events ──────────────────────────────────────────────────
// Server-side notification feed: one row per inbound interaction
// (like / vibe / follow / match / message) for `accountId` (the recipient).
export const activityEvents = pgTable("activity_events", {
  id: id(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  actorId: text("actor_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'like' | 'vibe' | 'follow' | 'match' | 'message'
  data: jsonb("data").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  readAt: timestamp("read_at", { withTimezone: true }),
});

// ── Moderation: reports & copyright strikes ──────────────────────────
export const flagReports = pgTable("flag_reports", {
  id: id(),
  reporterId: text("reporter_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  targetAccountId: text("target_account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  description: text("description"),
  contentType: text("content_type"),
  contentId: text("content_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const strikes = pgTable("strikes", {
  id: id(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  term: text("term"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Profile <-> interests join (catalog-backed, optional) ────────────
export const profileInterests = pgTable(
  "profile_interests",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    interestLabel: text("interest_label").notNull(),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.interestLabel] })],
);

// ── Relations ────────────────────────────────────────────────────────
export const accountsRelations = relations(accounts, ({ one }) => ({
  profile: one(profiles, {
    fields: [accounts.id],
    references: [profiles.accountId],
  }),
}));

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  account: one(accounts, {
    fields: [profiles.accountId],
    references: [accounts.id],
  }),
  interestRows: many(profileInterests),
}));

export const profileInterestsRelations = relations(profileInterests, ({ one }) => ({
  profile: one(profiles, {
    fields: [profileInterests.profileId],
    references: [profiles.id],
  }),
}));

export type Account = typeof accounts.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
