CREATE TYPE "public"."moderation_audit_action" AS ENUM('thread_locked', 'thread_unlocked', 'thread_pinned', 'thread_unpinned', 'user_banned', 'user_unbanned', 'role_assigned', 'role_revoked', 'report_resolved', 'report_dismissed', 'post_deleted', 'thread_deleted');--> statement-breakpoint
CREATE TABLE "moderation_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"action" "moderation_audit_action" NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"target_user_id" uuid,
	"category_id" uuid,
	"thread_id" uuid,
	"post_id" uuid,
	"report_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."threads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_audit_logs" ADD CONSTRAINT "moderation_audit_logs_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_action_idx" ON "moderation_audit_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_actor_user_id_idx" ON "moderation_audit_logs" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_target_user_id_idx" ON "moderation_audit_logs" USING btree ("target_user_id");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_category_id_idx" ON "moderation_audit_logs" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_thread_id_idx" ON "moderation_audit_logs" USING btree ("thread_id");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_report_id_idx" ON "moderation_audit_logs" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "moderation_audit_logs_created_at_idx" ON "moderation_audit_logs" USING btree ("created_at" desc);
