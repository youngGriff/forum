---
name: forum-drizzle-repos
description: Implement or change Drizzle repositories (soft deletes, pagination, joins) without leaking Drizzle into domain/use-cases.
---

Use this skill when working in `backend/src/infrastructure/repositories/**` or `backend/src/infrastructure/db/**`.

Follow:
- `AGENTS.md`
- `docs/skills/drizzle-repos.md`

Checklist:
- Repos accept `db/tx` via constructor (no global db)
- Soft delete filtered by default in repo methods
- Avoid N+1: batch queries, bulk inserts
- Prefer single-transaction work via `IUnitOfWork` for multi-table use-cases

