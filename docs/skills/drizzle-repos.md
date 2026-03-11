# Drizzle Repository Playbook

## Where Repos Live

- Interfaces: `backend/src/domain/repositories/*`
- Implementations: `backend/src/infrastructure/repositories/Drizzle*.ts`

## Core Rules

- Repos receive `db` (or `tx`) via constructor; never import a global db
- Soft delete:
  - Default queries filter `deleted_at IS NULL`
  - Include deleted only when the interface explicitly allows it (e.g. moderation views)
- Prefer single-query batch operations:
  - `findPublicByIds(ids)` instead of N queries
  - `createMany()` for notifications

## Pagination Pattern

```ts
const offset = (pagination.page - 1) * pagination.limit;

const [rows, totalRows] = await Promise.all([
  db.select().from(table).where(where).limit(pagination.limit).offset(offset),
  db.select({ count: count() }).from(table).where(where),
]);

return { items: rows, total: Number(totalRows[0]?.count ?? 0) };
```

## Upsert Pattern

Use `INSERT ... ON CONFLICT ... DO UPDATE` / `DO NOTHING` where needed (subscriptions, reactions, etc.).

## Context Joins (Moderation)

When a list needs context (e.g. reports list showing thread + category), prefer returning a list item type
that includes the context, using a single join query:

- `reports -> posts -> threads -> categories`
- Keep the shape in the repository layer (e.g. `ReportListItem`) so use-cases remain thin.

## Unit of Work

- Use `IUnitOfWork.run()` when a use-case touches multiple tables atomically.
- Infra: `backend/src/infrastructure/db/DrizzleUnitOfWork.ts`
