# Auth Cookies + CSRF Playbook

## Token Strategy (This Repo)

- Access token: JWT, `httpOnly` cookie, path `/`, ~15m
- Refresh token: opaque random bytes, `httpOnly` cookie, path `/api/v1/auth/refresh`, ~7d
- CSRF:
  - `@fastify/csrf-protection` sets an **httpOnly secret cookie** (default `_csrf`)
  - Server generates a **token** via `reply.generateCsrf({ userInfo: userId })`
  - Frontend sends token in `X-CSRF-Token` for non-safe methods

## Backend Rules

- Env is centralized in `backend/src/infrastructure/config/env.ts` (required vars validated on boot)
- Auth reads `request.cookies.accessToken`
- Refresh route is public: `POST /api/v1/auth/refresh` (cookies carry refresh token)
- CSRF exempt routes (no token yet):
  - `POST /api/v1/auth/login`
  - `POST /api/v1/auth/register`
  - `POST /api/v1/auth/refresh`

## Frontend Rules

- axios uses `withCredentials: true`
- Base URL includes `/api/v1` and request paths are relative (`'auth/login'`, not `'/auth/login'`)
- Store only:
  - `user`, `activeBan`, `csrfToken`, role flags/ids
- Interceptor adds `X-CSRF-Token` from store on `POST/PATCH/DELETE`

## Gotchas

- CORS with credentials requires a specific `origin` (not `*`)
- Cookie `path` matters (refresh token only sent to refresh endpoint)
- `sameSite: 'strict'` is good for same-site dev; if cross-site in prod, revisit
