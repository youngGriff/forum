---
description: Step-by-step guide for adding a new backend use-case with repository, route, and unit test
---

## Adding a New Backend Use-Case

Follow this order strictly (Clean Architecture dependency direction):

### 1. Domain layer

Add the entity type (if new) to `backend/src/domain/entities/`.

Add the repository interface method (if needed) to `backend/src/domain/repositories/I<Name>Repository.ts`.

### 2. Use-Case

Create `backend/src/domain/use-cases/<ActionName>UseCase.ts`:
- Constructor receives only domain interfaces (no Drizzle, no Fastify)
- Throws typed domain errors from `backend/src/domain/errors.ts`
- No HTTP status codes, no `reply`, no `request`

### 3. Unit Test (required before route)

Create `backend/src/domain/use-cases/__tests__/<ActionName>UseCase.test.ts`:
- Mock all repository interfaces with `vi.fn()`
- Test success path + all error branches

Run tests to confirm:
```bash
cd backend && npm test
```

### 4. Repository implementation (if new interface method)

Add implementation in `backend/src/infrastructure/repositories/Drizzle<Name>Repository.ts`.
Read skill `forum-drizzle-repos` for patterns.

### 5. Bootstrap / DI wiring

Add use-case factory to the appropriate `backend/src/bootstrap/create<Feature>UseCases.ts`.
Wire it up in `backend/src/bootstrap/createUseCases.ts`.
Read skill `forum-bootstrap-di` for the full wiring map.

### 6. Route handler

Add route in `backend/src/application/routes/<feature>/`.
Read skill `forum-fastify-routes` for the route template.
Register the route in `backend/src/application/routes/index.ts`.
