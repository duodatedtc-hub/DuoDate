CREATE TABLE "audience_restrictions" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"restricted_account_id" text NOT NULL,
	"scope" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audience_restrictions_owner_viewer_scope_unique" UNIQUE("owner_id","restricted_account_id","scope")
);
--> statement-breakpoint
ALTER TABLE "audience_restrictions" ADD CONSTRAINT "audience_restrictions_owner_id_accounts_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audience_restrictions" ADD CONSTRAINT "audience_restrictions_restricted_account_id_accounts_id_fk" FOREIGN KEY ("restricted_account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;