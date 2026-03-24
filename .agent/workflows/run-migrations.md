---
description: Apply database migrations using drizzle-kit
---

## Running Migrations

Apply pending migrations (production-safe):
// turbo
```bash
cd backend && npm run db:migrate
```

Dev-only — push schema directly without migration files (faster, loses history):
```bash
cd backend && npm run db:push
```

Open Drizzle Studio (DB browser UI):
```bash
cd backend && npm run db:studio
```

Run migrations inside running Docker container:
```bash
docker-compose exec backend npm run db:migrate
```

> [!NOTE]
> Migration files are in `backend/drizzle/`. Never edit them manually after they are applied.
> Schema source of truth is `backend/src/infrastructure/db/schema.ts`.
