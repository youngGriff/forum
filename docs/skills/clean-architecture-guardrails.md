# Clean Architecture Guardrails (Forum)

## Dependency Rule

Inner layers know nothing about outer layers:

- `domain/` → no Drizzle, no Fastify, no WebSockets
- `use-cases/` → only depends on `domain` interfaces/types/errors
- `infrastructure/` → implements domain interfaces (Drizzle repos, services)
- `application/routes/` → thin adapters calling use-cases (Fastify only here)
- `main.ts` → manual DI and wiring

## Quick Checklist

- Domain/use-cases:
  - Only imports from `../domain/**`
  - Throws `AppError` subclasses from `domain/errors.ts`
  - No HTTP codes or Fastify reply usage
- Repositories:
  - Implement `domain/repositories/*`
  - Soft-delete is filtered by default
  - No global DB singleton usage inside repositories (db/tx passed in)
- Routes:
  - Validate inputs with Fastify JSON Schema
  - Call use-cases, return `{ data: ... }`
  - Auth/CSRF enforced via `onRequest` hooks (not inside use-case)
- DI:
  - Instantiate infra repos/services once in `backend/src/bootstrap/createInfrastructure.ts`
  - Create per-feature use-cases in `backend/src/bootstrap/create*UseCases.ts`
  - Pass use-cases to routes via `backend/src/bootstrap/registerRoutes.ts`
  - Centralize env validation in `backend/src/infrastructure/config/env.ts`

## Common Footguns

- Importing Drizzle schema or `db` from inside a use-case
- Putting authorization logic inside a route handler (should be use-case + PermissionService)
- Returning raw Fastify validation errors (must be normalized via global error handler)
- N+1 queries in use-cases (batch `findPublicByIds`, bulk insert notifications, etc.)
