---
name: forum-bootstrap-di
description: Maintain backend composition root (env parsing, infra creation, per-feature use-case factories, route/plugin registration).
---

Follow:
- `AGENTS.md`
- `docs/skills/bootstrap-di.md`

Checklist:
- Env is centralized in `backend/src/infrastructure/config/env.ts`
- `backend/src/main.ts` stays small
- Infra wiring lives in `backend/src/bootstrap/createInfrastructure.ts`
- Use-cases are split by feature:
  - `backend/src/bootstrap/createAuthUseCases.ts`
  - `backend/src/bootstrap/createForumUseCases.ts`
  - `backend/src/bootstrap/createModerationUseCases.ts`

