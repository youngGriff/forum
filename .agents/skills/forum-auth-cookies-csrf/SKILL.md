---
name: forum-auth-cookies-csrf
description: Work on auth cookies, refresh rotation, CSRF protection, and axios CSRF header behavior in this repo.
---

Follow:
- `AGENTS.md`
- `docs/skills/auth-cookies-csrf.md`

Hard rules:
- Tokens are cookies only (no localStorage)
- Refresh token is opaque random bytes stored as hashes in DB (not JWT)
- CSRF uses `@fastify/csrf-protection` (no manual middleware)
- Mutations require `X-CSRF-Token` and `fastify.csrfProtection`

