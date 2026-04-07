ALTER TYPE "public"."moderation_audit_action" ADD VALUE 'report_note_added' BEFORE 'post_deleted';--> statement-breakpoint
ALTER TYPE "public"."moderation_audit_action" ADD VALUE 'post_restored' BEFORE 'thread_deleted';--> statement-breakpoint
ALTER TYPE "public"."moderation_audit_action" ADD VALUE 'thread_restored';--> statement-breakpoint
CREATE TABLE "report_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "report_notes" ADD CONSTRAINT "report_notes_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_notes" ADD CONSTRAINT "report_notes_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "report_notes_report_id_idx" ON "report_notes" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "report_notes_author_user_id_idx" ON "report_notes" USING btree ("author_user_id");