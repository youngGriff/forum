---
name: forum-clean-architecture-guardrails
description: Enforce Clean Architecture rules (no Fastify/Drizzle imports in domain/use-cases; manual DI; thin routes).
---

Follow:
- `AGENTS.md`
- `docs/skills/clean-architecture-guardrails.md`

When making changes, sanity-check:
- domain/use-cases import boundaries
- authorization decisions live in use-cases/PermissionService (not routes)
- repositories filter soft-deleted rows by default

