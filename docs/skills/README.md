# Repo Skills

These are lightweight, project-specific "skills" (playbooks) for common tasks in this repo.

- They are meant to be quick references for humans (and for future us).
- The Codex-readable project skills live in `.agents/skills/**/SKILL.md` and reference these documents.

## Index

- `fastify-routes.md` — how we add Fastify routes (schema/auth/csrf/DI)
- `drizzle-repos.md` — Drizzle repository patterns (soft delete, pagination, tx/UoW)
- `auth-cookies-csrf.md` — access/refresh cookies + CSRF + axios interceptor gotchas
- `react-query-pages.md` — React Router + TanStack Query page patterns
- `clean-architecture-guardrails.md` — Clean Architecture rules (where code goes, what not to import)
- `bootstrap-di.md` — backend composition root (env, infrastructure, per-feature use-case factories)
