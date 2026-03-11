---
name: forum-react-query-pages
description: Implement React pages using React Router v6 + TanStack Query v5 + axios conventions from AGENTS.md.
---

Follow:
- `AGENTS.md`
- `docs/skills/react-query-pages.md`

Checklist:
- All server state in TanStack Query
- Auth/user in Zustand only (no tokens)
- Keep pagination/filters in `useSearchParams()` when it improves shareability
- Parse errors via `normalizeApiError()`, show field errors via validation store

