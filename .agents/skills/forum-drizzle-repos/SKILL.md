---
name: forum-drizzle-repos
description: Implement or change Drizzle repositories (soft deletes, pagination, joins) without leaking Drizzle into domain/use-cases.
---

Use this skill when working in `backend/src/infrastructure/repositories/**` or `backend/src/infrastructure/db/**`.

Read `docs/skills/drizzle-repos.md` only if you need examples for pagination/upsert/join patterns.

Checklist:
- Repos accept `db/tx` via constructor (no global db)
- Soft delete filtered by default in repo methods
- Avoid N+1: batch queries, bulk inserts
- Prefer single-transaction work via `IUnitOfWork` for multi-table use-cases
- Keep Drizzle usage inside infrastructure only
- Return domain-friendly shapes from repositories so use-cases stay thin
