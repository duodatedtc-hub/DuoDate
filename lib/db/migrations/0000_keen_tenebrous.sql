-- Upgrade-safe migration: creates the full schema on a fresh database AND
-- additively upgrades a database that already has the pre-existing tables
-- (accounts/profiles/likes/passes/matches/follows/interests/vibes) by adding
-- the new tables (member_emails, founder_claims), the new profiles columns,
-- and the new unique indexes. Every statement is idempotent.
CREATE TABLE IF NOT EXISTS "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"clerk_user_id" text,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_clerk_user_id_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "follows" (
	"id" text PRIMARY KEY NOT NULL,
	"follower_id" text NOT NULL,
	"following_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "follows_pair_unique" UNIQUE("follower_id","following_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "founder_claims" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"number" integer NOT NULL,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "founder_claims_account_id_unique" UNIQUE("account_id"),
	CONSTRAINT "founder_claims_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "interests" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "interests_label_unique" UNIQUE("label")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "likes" (
	"id" text PRIMARY KEY NOT NULL,
	"from_account_id" text NOT NULL,
	"to_account_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "likes_from_to_unique" UNIQUE("from_account_id","to_account_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "matches" (
	"id" text PRIMARY KEY NOT NULL,
	"account_a_id" text NOT NULL,
	"account_b_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_pair_unique" UNIQUE("account_a_id","account_b_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_emails" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "passes" (
	"id" text PRIMARY KEY NOT NULL,
	"from_account_id" text NOT NULL,
	"to_account_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "passes_from_to_unique" UNIQUE("from_account_id","to_account_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "profile_interests" (
	"profile_id" text NOT NULL,
	"interest_label" text NOT NULL,
	CONSTRAINT "profile_interests_profile_id_interest_label_pk" PRIMARY KEY("profile_id","interest_label")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"account_type" text DEFAULT 'couple' NOT NULL,
	"name1" text DEFAULT '' NOT NULL,
	"name2" text DEFAULT '' NOT NULL,
	"account_name" text,
	"group_members" text[] DEFAULT '{}' NOT NULL,
	"age1" integer,
	"age2" integer,
	"about" text,
	"vibe" text,
	"interests" text[] DEFAULT '{}' NOT NULL,
	"match_types" text[] DEFAULT '{}' NOT NULL,
	"matching_interests" text[] DEFAULT '{}' NOT NULL,
	"availability" text[] DEFAULT '{}' NOT NULL,
	"careers" text[] DEFAULT '{}' NOT NULL,
	"date_budget" text,
	"show_date_budget" boolean DEFAULT false NOT NULL,
	"relationship_status" text,
	"together_since" text,
	"kids" text,
	"faith" text,
	"duo_answers" text[] DEFAULT '{}' NOT NULL,
	"location" text,
	"lat" double precision,
	"lng" double precision,
	"profile_photo" text,
	"cover_photo" text,
	"gradient_colors" text[] DEFAULT '{}' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"couple_level" integer DEFAULT 1 NOT NULL,
	"business_name" text,
	"business_description" text,
	"business_industry" text,
	"business_website" text,
	"business_logo" text,
	"business_location" text,
	"business_registration_number" text,
	"business_email" text,
	"business_phone" text,
	"business_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"story_covers" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_account_id_unique" UNIQUE("account_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vibes" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "vibes_label_unique" UNIQUE("label")
);
--> statement-breakpoint
-- Additive upgrades for pre-existing databases (no-ops on fresh ones).
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "business_location" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "business_registration_number" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "business_email" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "business_phone" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "business_links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "story_covers" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_accounts_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "follows" ADD CONSTRAINT "follows_following_id_accounts_id_fk" FOREIGN KEY ("following_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "founder_claims" ADD CONSTRAINT "founder_claims_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "likes" ADD CONSTRAINT "likes_from_account_id_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "likes" ADD CONSTRAINT "likes_to_account_id_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matches" ADD CONSTRAINT "matches_account_a_id_accounts_id_fk" FOREIGN KEY ("account_a_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matches" ADD CONSTRAINT "matches_account_b_id_accounts_id_fk" FOREIGN KEY ("account_b_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "member_emails" ADD CONSTRAINT "member_emails_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "passes" ADD CONSTRAINT "passes_from_account_id_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "passes" ADD CONSTRAINT "passes_to_account_id_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "profile_interests" ADD CONSTRAINT "profile_interests_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "profiles" ADD CONSTRAINT "profiles_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
-- Deterministic reconciliation of legacy data before the case-insensitive
-- unique indexes: keep the earliest-created row per lower(email); later
-- duplicate account names are nulled out (owners re-pick a name in-app).
DELETE FROM "member_emails" me USING "member_emails" keeper
WHERE lower(me."email") = lower(keeper."email")
  AND (keeper."created_at", keeper."id") < (me."created_at", me."id");--> statement-breakpoint
UPDATE "profiles" p SET "account_name" = NULL
WHERE p."account_name" IS NOT NULL
  AND p."account_type" <> 'business'
  AND EXISTS (
    SELECT 1 FROM "profiles" keeper
    WHERE keeper."account_name" IS NOT NULL
      AND keeper."account_type" <> 'business'
      AND lower(keeper."account_name") = lower(p."account_name")
      AND (keeper."created_at", keeper."id") < (p."created_at", p."id")
  );--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "member_emails_email_unique" ON "member_emails" USING btree (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "profiles_account_name_unique" ON "profiles" USING btree (lower("account_name")) WHERE "profiles"."account_name" is not null and "profiles"."account_type" <> 'business';
