---
name: forum-react-query-pages
description: Implement React pages in this repo using React Router v6, TanStack Query v5, Zustand, and the shared axios/query conventions.
---

Use this skill for frontend page work with React Router + TanStack Query + axios.

Read `docs/skills/react-query-pages.md` only if you need example page/query patterns.

Checklist:
- All server state in TanStack Query
- Auth/user in Zustand only (no tokens)
- Keep pagination/filters in `useSearchParams()` when it improves shareability
- Parse errors via `normalizeApiError()`, show field errors via validation store
- Prefer `frontend/src/lib/queryKeys.ts` for query keys and invalidation
- Keep UI-only state local (`useState`) unless it is truly shared client state
