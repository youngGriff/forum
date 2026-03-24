---
name: forum-fastify-routes
description: Add or change backend Fastify routes in this repo (schema/auth/csrf + manual DI wiring).
---

Use this skill when working in `backend/src/application/routes/**`.

Read `docs/skills/fastify-routes.md` only when you need a concrete route template or DI wiring checklist.

Checklist:
- Validate inputs with Fastify JSON Schema (`additionalProperties: false`)
- Mutations (`POST/PATCH/DELETE`) use `onRequest: [fastify.authenticate, fastify.csrfProtection]` unless explicitly exempt
- Keep handlers thin: call use-cases only, return `{ data: ... }`
- Safe methods (`GET/HEAD/OPTIONS`) do not need CSRF
- Auth cookie source of truth is `request.cookies.accessToken`
- Wire DI through:
  - `backend/src/bootstrap/create*UseCases.ts`
  - `backend/src/bootstrap/createUseCases.ts`
  - `backend/src/application/routes/index.ts`
