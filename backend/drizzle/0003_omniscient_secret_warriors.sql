ALTER TABLE "users" ADD COLUMN "avatar_file_id" uuid;--> statement-breakpoint
UPDATE "users"
SET "avatar_file_id" = "files"."id"
FROM "files"
WHERE "users"."avatar_file_id" IS NULL
  AND "users"."avatar_url" IS NOT NULL
  AND "users"."avatar_url" = "files"."public_url"
  AND "files"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_file_id_files_id_fk" FOREIGN KEY ("avatar_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
