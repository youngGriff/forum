CREATE TABLE "muted_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "muted_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"thread_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"new_post" boolean DEFAULT true NOT NULL,
	"thread_locked" boolean DEFAULT true NOT NULL,
	"quote" boolean DEFAULT true NOT NULL,
	"mention" boolean DEFAULT true NOT NULL,
	"moderation" boolean DEFAULT true NOT NULL,
	"report_received" boolean DEFAULT true NOT NULL,
	"report_resolved" boolean DEFAULT true NOT NULL,
	"reaction" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "muted_categories" ADD CONSTRAINT "muted_categories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "muted_categories" ADD CONSTRAINT "muted_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "muted_threads" ADD CONSTRAINT "muted_threads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "muted_threads" ADD CONSTRAINT "muted_threads_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."threads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "muted_categories_user_category_unique" ON "muted_categories" USING btree ("user_id","category_id");--> statement-breakpoint
CREATE INDEX "muted_categories_user_id_idx" ON "muted_categories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "muted_categories_category_id_idx" ON "muted_categories" USING btree ("category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "muted_threads_user_thread_unique" ON "muted_threads" USING btree ("user_id","thread_id");--> statement-breakpoint
CREATE INDEX "muted_threads_user_id_idx" ON "muted_threads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "muted_threads_thread_id_idx" ON "muted_threads" USING btree ("thread_id");