# Fastify Routes Playbook

## Where Routes Live

- `backend/src/application/routes/*.routes.ts`
- Registered from `backend/src/application/routes/index.ts`
- Whole API mounted in `backend/src/main.ts` with `prefix: '/api/v1'`

## Route Template

```ts
fastify.post(
  '/things',
  {
    onRequest: [fastify.authenticate, fastify.csrfProtection],
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string', minLength: 1 } },
        additionalProperties: false,
      },
    },
  },
  async (request, reply) => {
    const { name } = request.body as { name: string };
    const result = await options.createThingUseCase.execute({
      requesterId: request.user.id,
      name,
    });
    return reply.code(201).send({ data: result });
  },
);
```

## Auth + CSRF Rules

- Public routes: no `fastify.authenticate`
- Safe methods (`GET`, `HEAD`, `OPTIONS`): CSRF not required
- Mutations (`POST`, `PATCH`, `DELETE`): add `fastify.csrfProtection`
- Auth cookie source of truth: `request.cookies.accessToken` (no Authorization header)

## Validation Rules

- All validation via Fastify JSON Schema
- Always set `additionalProperties: false` on objects
- For PATCH: use `minProperties: 1`

## DI Wiring Steps

1. Add use-case to `ApiRoutesOptions` in `backend/src/application/routes/index.ts`
2. Pass it into `fastify.register(featureRoutes, { ... })`
3. Create the use-case instance in the correct feature factory:
   - `backend/src/bootstrap/createAuthUseCases.ts`
   - `backend/src/bootstrap/createForumUseCases.ts`
   - `backend/src/bootstrap/createModerationUseCases.ts`
4. Ensure it’s included in `backend/src/bootstrap/createUseCases.ts`
5. It will be passed into `app.register(apiRoutes, { ... })` via `backend/src/bootstrap/registerRoutes.ts`
