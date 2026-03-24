---
name: forum-clean-architecture-guardrails
description: Enforce Clean Architecture rules (no Fastify/Drizzle imports in domain/use-cases; manual DI; thin routes).
---

Use this skill when a change risks crossing architectural boundaries.

Read `docs/skills/clean-architecture-guardrails.md` only if you need the longer checklist.

When making changes, sanity-check:
- `domain/**` knows nothing about Fastify, Drizzle, WebSockets, or SDK clients
- domain/use-cases import boundaries
- use-cases depend on domain interfaces/types only
- authorization decisions live in use-cases/PermissionService (not routes)
- routes stay thin: validate input, call use-case, map response
- repositories filter soft-deleted rows by default
- DI remains manual and explicit
