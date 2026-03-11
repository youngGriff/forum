# Backend Bootstrap + Manual DI

## Goal

Keep `backend/src/main.ts` small and keep all wiring explicit (no DI containers).

## Files

- `backend/src/infrastructure/config/env.ts`
  - Loads dotenv
  - Validates required env vars
  - Exposes typed config (`env`)
- `backend/src/bootstrap/createApp.ts`
  - Creates Fastify instance + AJV settings
  - Registers global error handler
- `backend/src/bootstrap/registerPlugins.ts`
  - Registers core plugins (cors/csrf/auth)
- `backend/src/bootstrap/createInfrastructure.ts`
  - Creates `db`
  - Instantiates repositories/services
  - Creates `IUnitOfWork`
- `backend/src/bootstrap/createAuthUseCases.ts`
- `backend/src/bootstrap/createForumUseCases.ts`
- `backend/src/bootstrap/createModerationUseCases.ts`
  - Per-feature use-case factories
- `backend/src/bootstrap/createUseCases.ts`
  - Aggregates all feature use-cases into a single object for route registration
- `backend/src/bootstrap/registerRoutes.ts`
  - Registers `apiRoutes` with prefix `/api/v1`

## Adding A New Use Case

1. Add the use-case class in `backend/src/domain/use-cases/*`
2. Wire it in the correct feature factory:
   - auth → `createAuthUseCases.ts`
   - forum → `createForumUseCases.ts`
   - moderation → `createModerationUseCases.ts`
3. Ensure it’s included by `createUseCases.ts` (spread result)
4. Add it to route plugin options (types + wiring) in `backend/src/application/routes/index.ts`

