ALTER TABLE "profiles" ADD COLUMN "show_business_email" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "show_business_phone" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Backfill: any existing business row whose four identity fields are not all
-- present and valid should be treated as unverified. This covers legacy rows
-- that may have been saved before the strict field requirements were introduced.
-- Rows are marked unverified when any of the four required fields are null,
-- empty, or obviously malformed (reg number not matching 8-char alphanumeric,
-- email missing @, phone fewer than 7 digits after stripping non-digit chars).
UPDATE "profiles"
SET "verified" = false
WHERE "account_type" = 'business'
  AND "verified" = true
  AND NOT (
    "business_name" IS NOT NULL
    AND trim("business_name") <> ''
    AND "business_registration_number" IS NOT NULL
    AND "business_registration_number" ~ '^[A-Z0-9]{8}$'
    AND "business_email" IS NOT NULL
    AND "business_email" ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    AND "business_phone" IS NOT NULL
    AND trim("business_phone") ~ '^[+()0-9[:space:].-]+$'
    AND length(regexp_replace("business_phone", '\D', '', 'g')) >= 7
    AND length(regexp_replace("business_phone", '\D', '', 'g')) <= 20
  );
