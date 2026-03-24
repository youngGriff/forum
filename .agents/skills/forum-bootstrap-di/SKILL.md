---
name: forum-bootstrap-di
description: Maintain backend composition root (env parsing, infra creation, per-feature use-case factories, route/plugin registration).
---

Use this skill when changing backend composition root or feature wiring.

Read `docs/skills/bootstrap-di.md` only if you need the fuller step-by-step factory map.

Checklist:
- Env is centralized in `backend/src/infrastructure/config/env.ts`
- `backend/src/main.ts` stays small
- Infra wiring lives in `backend/src/bootstrap/createInfrastructure.ts`
- Use-cases are split by feature:
  - `backend/src/bootstrap/createAuthUseCases.ts`
  - `backend/src/bootstrap/createForumUseCases.ts`
  - `backend/src/bootstrap/createModerationUseCases.ts`
- Route/plugin registration stays in dedicated bootstrap helpers, not inline in `main.ts`
- Prefer explicit manual wiring; do not introduce DI containers
