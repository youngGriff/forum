ALTER TABLE "files" ADD COLUMN "type" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ALTER COLUMN "type" DROP DEFAULT;
