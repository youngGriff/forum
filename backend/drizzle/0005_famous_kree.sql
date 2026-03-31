CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
DROP INDEX IF EXISTS "posts_content_search_idx";
--> statement-breakpoint
CREATE INDEX "posts_content_search_idx" ON "posts" USING gin (to_tsvector('simple', "content"));
--> statement-breakpoint
DROP INDEX IF EXISTS "posts_content_trgm_idx";
--> statement-breakpoint
CREATE INDEX "posts_content_trgm_idx" ON "posts" USING gin ("content" gin_trgm_ops);
