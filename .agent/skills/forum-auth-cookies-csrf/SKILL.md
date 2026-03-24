---
name: forum-auth-cookies-csrf
description: Work on auth cookies, refresh rotation, CSRF protection, and axios CSRF header behavior in this repo.
---

Use this skill for backend/frontend auth session flows:
- cookies (`accessToken`, `refreshToken`, readable `csrfToken`)
- `GET /api/v1/me` bootstrap
- refresh rotation
- axios CSRF header behavior

Read `docs/skills/auth-cookies-csrf.md` only when you need concrete examples or route/interceptor details.

Hard rules:
- Tokens are cookies only (no localStorage)
- Refresh token is opaque random bytes stored as hashes in DB (not JWT)
- CSRF uses `@fastify/csrf-protection` (no manual middleware)
- Mutations require `X-CSRF-Token` and `fastify.csrfProtection`
- Access token comes from `request.cookies.accessToken`, not `Authorization`
- Frontend auth state stores session/user info only — never raw tokens
