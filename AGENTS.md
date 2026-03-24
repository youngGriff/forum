# Forum Project — AGENTS.md

## Overview

Thematic forum (dev/gaming style). Clean Architecture with strict layer separation.

---

## Stack

- **Backend:** Node.js, Fastify, Drizzle ORM v0.36+, PostgreSQL
- **DB Driver:** postgres.js (NOT node-postgres)
- **Frontend:** React + Vite (no Next.js)
- **Auth:** JWT access tokens via @fastify/jwt + opaque refresh tokens (random bytes, stored as hashes in DB)
- **Realtime:** WebSockets (@fastify/websocket)
- **File storage:** MinIO for local/dev, AWS S3 or other S3-compatible provider for production
- **Containerization:** Docker + docker-compose

---

## Architecture: Clean Architecture

Strict dependency rule — inner layers know NOTHING about outer layers:

```
domain → no knowledge of Drizzle, Fastify, or WebSockets
use-cases → depend only on interfaces defined in domain
infrastructure → implements domain interfaces
routes → thin layer, calls use-cases only
```

**NEVER:**

- Import Drizzle in domain or use-cases
- Import Fastify in domain or use-cases
- Call WebSocket directly from use-cases
- Put business logic in route handlers
- Use InversifyJS or any DI container — manual DI only

---

## Folder Structure

```
backend/
└── src/
    ├── bootstrap/                # App composition root helpers (manual DI factories)
    ├── domain/
    │   ├── entities/              # Pure TypeScript types, no dependencies
    │   ├── repositories/          # Interfaces: IThreadRepository, IPostRepository, etc.
    │   ├── services/              # Interfaces: INotificationService, IPermissionService
    │   ├── types/                 # Shared types: Pagination, WsMessage, etc.
    │   └── use-cases/
    │       └── __tests__/         # Unit tests for use-cases
    │
    ├── infrastructure/
    │   ├── db/
    │   │   ├── schema.ts          # Drizzle schema
    │   │   ├── index.ts           # DB connection via postgres.js
    │   │   └── DrizzleUnitOfWork.ts
    │   ├── config/
    │   │   ├── env.ts            # Centralized env parsing/validation (dotenv) + typed config
    │   │   └── getFrontendUrl.ts
    │   ├── repositories/          # Drizzle implementations of domain interfaces
    │   ├── services/
    │   │   ├── WebSocketNotificationService.ts
    │   │   └── PermissionService.ts
    │   ├── websocket/
    │   │   └── ConnectionManager.ts
    │   └── plugins/               # Fastify plugins (auth, cors, csrf, websocket)
    │
    ├── application/
    │   └── routes/                # Fastify route handlers, grouped by feature
    │
    └── main.ts                    # Entrypoint (create app, register plugins/routes, listen)

frontend/
└── src/
    ├── components/
    ├── pages/
    ├── hooks/
    ├── api/                       # axios instance + request functions
    └── main.tsx
```

---

## Database Schema

### Key decisions

- **Roles are per-category.** A user can be moderator in "gaming" but member in "dev".
  `category_id NULL` + `role = 'admin'` means global admin.
  Do NOT store 'member' role in user_roles — absence of row means member.
- **Posts are flat** — no nested replies. Quoting via content (markdown) + quoteIds for notifications.
- **Soft deletes everywhere** — never hard delete posts, threads, or users.
- **Bans are a separate table** — supports history, temporary bans, and revocation.
- **Banned users can read but cannot write** — ban check only in write use-cases.

### Tables

```sql
users
  id uuid default gen_random_uuid(),
  email varchar unique,
  username varchar unique,
  password_hash varchar(60),       -- bcrypt, always 60 chars, salt embedded
  avatar_url text nullable,
  deleted_at timestamp nullable,
  deleted_by uuid nullable references users,
  created_at, updated_at

categories
  id uuid, name varchar, slug varchar unique,
  description text, display_order integer, created_at

user_roles
  id uuid, user_id references users,
  category_id uuid nullable references categories,
  role enum('admin', 'moderator', 'member'),
  created_at
  UNIQUE (user_id, category_id)
  UNIQUE (user_id) WHERE category_id IS NULL   -- enforce single global admin row
  INDEX on user_id

-- Enforce single global admin row (Postgres partial unique index)
CREATE UNIQUE INDEX user_roles_one_admin_per_user
  ON user_roles (user_id)
  WHERE category_id IS NULL;

-- Moderators must be scoped to a category
ALTER TABLE user_roles
  ADD CONSTRAINT user_roles_moderator_category_required
  CHECK (role <> 'moderator' OR category_id IS NOT NULL);

threads
  id uuid, title varchar(255),
  category_id references categories,
  author_id references users,
  is_pinned boolean default false,
  is_locked boolean default false,
  view_count integer default 0,
  deleted_at timestamp nullable,
  deleted_by uuid nullable references users,
  created_at, updated_at
  INDEX on category_id, author_id

posts
  id uuid, content text,
  thread_id references threads,
  author_id references users,
  quote_ids uuid[] default '{}',   -- postIds for notifications only, frontend handles rendering
  deleted_at timestamp nullable,
  deleted_by uuid nullable references users,
  delete_reason text nullable,
  created_at, updated_at
  INDEX on thread_id, author_id

thread_subscriptions
  id uuid, user_id references users,
  thread_id references threads, created_at
  UNIQUE (user_id, thread_id)
  INDEX on user_id, thread_id

notifications
  id uuid, user_id references users,
  type varchar(50), payload jsonb,
  is_read boolean default false, created_at
  INDEX on (user_id, is_read), (user_id, created_at DESC)

bans
  id uuid, user_id references users,
  banned_by references users,
  reason text,
  expires_at timestamp nullable,   -- null = permanent
  created_at,
  revoked_at timestamp nullable,
  revoked_by uuid nullable references users
  INDEX on user_id, (user_id, revoked_at)

reports
  id uuid, reporter_id references users,
  post_id references posts,
  reason text,
  status enum('open', 'resolved', 'dismissed') default 'open',
  resolved_by uuid nullable references users,
  resolve_note text nullable, created_at
  INDEX on status, post_id, reporter_id

post_reactions
  id uuid, post_id references posts, user_id references users,
  type enum('like', 'heart', 'fire', 'thinking', 'laugh'),
  created_at timestamp
  UNIQUE (post_id, user_id)   -- one record per user per post, UPDATE to change type
  INDEX on post_id, user_id

refresh_tokens
  id uuid, user_id references users,
  token_hash varchar unique,       -- store hash, never raw token
  expires_at timestamp,
  revoked_at timestamp nullable,
  created_at
  INDEX on token_hash, user_id
```

---

## ORM

- Drizzle ORM v0.36+
- Driver: **postgres.js** (import from 'postgres')
- Schema location: `src/infrastructure/db/schema.ts`
- Migrations: drizzle-kit, config in `drizzle.config.ts`
- **Do NOT use** Prisma, Sequelize, or TypeORM
- All repositories receive db/tx instance via constructor — never import global db in repositories

---

## File Storage

- Use `IFileStorage` in domain/service boundaries — never import S3/MinIO SDKs outside infrastructure
- Local/dev provider: **MinIO**
- Production provider: **AWS S3** or another **S3-compatible** object storage
- MinIO uses the same S3-compatible API, so infrastructure can share one adapter implementation
- `FILE_STORAGE_PROVIDER=minio|s3`
- For MinIO use:
  - `MINIO_ENDPOINT`
  - `MINIO_PUBLIC_BASE_URL`
  - `MINIO_ROOT_USER`
  - `MINIO_ROOT_PASSWORD`
- For S3 use:
  - `S3_ACCESS_KEY`
  - `S3_SECRET_KEY`
  - optional `S3_ENDPOINT` for non-AWS S3-compatible providers
  - optional `S3_PUBLIC_BASE_URL`
- Shared storage env:
  - `STORAGE_BUCKET`
  - `STORAGE_REGION`

---

## Transactions: Unit of Work Pattern

Use `IUnitOfWork` for operations that touch multiple tables atomically.

```typescript
// domain/IUnitOfWork.ts
interface IUnitOfWork {
  postRepository: IPostRepository;
  threadRepository: IThreadRepository;
  categoryRepository: ICategoryRepository;
  run<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T>;
}
```

- Single-table operations → use repository directly
- Multi-table operations → always use IUnitOfWork
- `DrizzleUnitOfWork` passes `tx` to all repositories inside `db.transaction()`

---

## Authentication

### Token storage strategy

- **Access token:** JWT, expiry from `ACCESS_TOKEN_TTL_MINUTES` → `httpOnly` cookie, path `/`
- **Refresh token:** `crypto.randomBytes(32)`, expiry from `REFRESH_TOKEN_TTL_DAYS` → `httpOnly` cookie, path `/api/v1/auth/refresh`
- **CSRF secret cookie:** managed by `@fastify/csrf-protection` — keep it `httpOnly`
- **CSRF token cookie:** separate readable `csrfToken` cookie (NOT httpOnly), set after login/refresh/`GET /me`
- **Never store tokens in localStorage or Zustand** — cookies only
- **Zustand authStore stores only session state:** `user`, `activeBan`, `permissions`

### Cookie settings

```typescript
const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
}

// access token
{ ...cookieBase, path: '/', maxAge: 60 * 15 }

// refresh token — restricted path, only sent to refresh endpoint
{ ...cookieBase, path: '/api/v1/auth/refresh', maxAge: 60 * 60 * 24 * 7 }
```

### Login/Refresh response body

```typescript
// body contains NO tokens — only user data
type AuthResponse = {
  data: {
    user: PublicUser;
    activeBan: { reason: string; expiresAt: Date | null } | null;
    permissions: {
      isAdmin: boolean;
      moderatorCategoryIds: string[];
    };
  };
};
```

### CSRF Protection — @fastify/csrf-protection

Use `@fastify/csrf-protection` v7+ — do NOT write manual CSRF middleware.

**Why not manual:** Double Submit Cookie is vulnerable to Cookie Tossing (CVE-2023-27495) —
attacker can inject their own `_csrf` cookie from a subdomain and generate a valid token.
`@fastify/csrf-protection` with `getUserInfo` binds token to the authenticated user,
preventing this attack.

```bash
npm install @fastify/csrf-protection @fastify/cookie
```

```typescript
// infrastructure/plugins/csrf.plugin.ts
fastify.register(require('@fastify/cookie'), {
  secret: process.env.COOKIE_SECRET,
});

fastify.register(require('@fastify/csrf-protection'), {
  sessionPlugin: '@fastify/cookie',
  cookieOpts: {
    httpOnly: true, // secret cookie stays unreadable by JS
    signed: true, // signed via COOKIE_SECRET
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  },
  getUserInfo: (req) => req.user?.id ?? 'anonymous',
  // ↑ binds CSRF token to authenticated user — prevents Cookie Tossing
});
```

Generate token after login, refresh, and `GET /me`:

```typescript
// after setting auth cookies
const csrfToken = await reply.generateCsrf();
reply.setCookie('csrfToken', csrfToken, {
  httpOnly: false,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

return reply.send({ data: { user, activeBan, permissions } });
```

Protect routes:

```typescript
fastify.post('/threads', {
  onRequest: [fastify.authenticate, fastify.csrfProtection],
  handler: async (req, reply) => { ... }
})
```

CSRF exempt (no token exists yet):

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/refresh`

Safe methods exempt automatically: `GET`, `HEAD`, `OPTIONS`

### Auth middleware

Reads access token from `request.cookies.accessToken` — NOT from Authorization header.

### Session bootstrap on app start

On `AppLayout` mount → `GET /api/v1/me` (cookies sent automatically).
On success: populate authStore with user data and permissions.
On failure: user is unauthenticated (cookie expired, absent, or invalid) — this is normal.
Show full-page spinner until `/me` resolves.

### Refresh token rotation

Revoke old refresh token + create new one in single DB operation.
New CSRF token generated on every refresh via `reply.generateCsrf()`.
`POST /api/v1/auth/refresh` remains a runtime fallback for 401s in the axios interceptor — not the primary bootstrap flow.

### Logout

`DELETE /api/v1/auth/logout`

- requires authentication
- clears `accessToken`, `refreshToken`, and readable `csrfToken` cookies
- revokes the current refresh token if present
- frontend should call logout endpoint, clear auth store, disconnect WebSocket, and redirect to `/login`

### Security rules

- Never reveal whether email exists — always "Invalid email or password" on 401
- `revokeAllForUser()` on ban and password change
- bcrypt salt embedded in hash — do NOT store separately
- One `JWT_ACCESS_SECRET` — refresh tokens are not JWT, no second secret needed
- Never set `domain` attribute on cookies — prevents subdomain Cookie Tossing
- `@fastify/csrf-protection` with `getUserInfo` — binds CSRF token to user session

### Required .env additions

```
COOKIE_SECRET=        # for @fastify/cookie signing — long random string
FRONTEND_URL=         # for CORS — never use '*' with credentials: true
ACCESS_TOKEN_TTL_MINUTES=15
REFRESH_TOKEN_TTL_DAYS=7
```

### CORS config

```typescript
// credentials: true requires specific origin — never use '*'
fastify.register(cors, {
  origin: process.env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
});
```

---

## Roles & Permissions

### Role hierarchy

- `admin` (category_id: null) — global, can do everything
- `moderator` (category_id: X) — can moderate only that specific category
- `member` — default, no row in user_roles needed

### IPermissionService (pure logic, no DB calls)

```typescript
interface IPermissionService {
  isAdmin(roles: UserRole[]): boolean;
  isModeratorOf(roles: UserRole[], categoryId: string): boolean;
  canDeletePost(roles: UserRole[], post: Post, categoryId: string): boolean;
  canEditPost(roles: UserRole[], post: Post): boolean; // author only
  canLockThread(roles: UserRole[], categoryId: string): boolean;
  canPinThread(roles: UserRole[], categoryId: string): boolean;
  canBanUser(roles: UserRole[]): boolean; // admin only
  canAssignModerator(roles: UserRole[]): boolean; // admin only
}
```

### Rules

- `canEditPost` — **author only**. Moderators can DELETE but never EDIT others' posts.
- `canBanUser` — admin only. Moderators cannot ban.
- `canAssignModerator` — admin only. Moderators cannot promote others.
- `category_id` must be NOT NULL for `moderator` rows (only `admin` can have `NULL`) — enforced at DB level.
- Load roles ONCE at start of use-case — never query per check (avoid N+1).
- Admins cannot be banned.

---

## Bans

- Banned users **can read** — browse threads and view posts
- Banned users **cannot write** — no creating threads or posts
- `assertCanWrite(userId)` in IBanRepository — call only in write use-cases
  Throws ForbiddenError with `{ reason, expiresAt }` if active ban found
- Active ban: `revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())`
- On ban: immediately call `refreshTokenRepository.revokeAllForUser(targetUserId)`

---

## Quotes

- `content` field contains markdown with embedded quote formatting — frontend handles rendering
- `quote_ids uuid[]` stores referenced post IDs — used **only for notifications**
- Backend validates all `quote_ids` belong to the same thread
- Backend does NOT validate quoted text matches original content
- Max 5 quote_ids per post
- Notify unique authors of quoted posts — skip self-quotes
- One notification per author even if multiple posts from same author quoted

---

## Notifications

### INotificationService (facade, lives in domain/services)

```typescript
interface INotificationService {
  notifyThreadSubscribers(event: 'new_post' | 'thread_locked', threadId: string): Promise<void>;
  notifyQuote(dto: QuoteNotificationDTO): Promise<void>;
  notifyModeration(dto: ModerationNotificationDTO): Promise<void>;
  notifyReportReceived(moderatorIds: string[], reportId: string): Promise<void>;
  notifyReportResolved(
    reporterId: string,
    reportId: string,
    outcome: 'resolved' | 'dismissed',
  ): Promise<void>;
}
```

### INotificationRepository

```typescript
interface INotificationRepository {
  create(dto: CreateNotificationDTO): Promise<Notification>;
  createMany(dtos: CreateNotificationDTO[]): Promise<void>; // bulk insert — single SQL query
  findByUser(
    userId: string,
    pagination: Pagination,
  ): Promise<{ notifications: Notification[]; total: number; unreadCount: number }>;
  markAllRead(userId: string): Promise<void>;
  markRead(id: string, userId: string): Promise<void>;
  findThreadSubscribers(threadId: string): Promise<string[]>;
  countUnread(userId: string): Promise<number>;
}
```

### WebSocket message types

```typescript
type WsMessage =
  | { type: 'new_post'; threadId: string; post: PostWithMeta }
  | { type: 'thread_locked'; threadId: string }
  | { type: 'quote'; postId: string; threadId: string; quotedBy: PublicUser }
  | {
      type: 'moderation';
      action: 'banned' | 'unbanned' | 'post_deleted';
      reason: string;
      expiresAt?: Date;
    }
  | { type: 'report_received'; reportId: string }
  | { type: 'report_resolved'; reportId: string; outcome: 'resolved' | 'dismissed' }
  | { type: 'notification_count'; count: number };
```

### Pattern in WebSocketNotificationService (always in this order)

1. Fetch subscribers
2. Batch insert all notifications in one query via `createMany` (await) — atomic, one SQL insert
3. Send via ConnectionManager to each subscriber (no await — fire and forget)

**Never use Promise.all with individual `create` calls** — use `createMany` for bulk notifications.
Benefits: single SQL query, atomic (all or nothing), significantly faster.

### Thread subscriptions

- Auto-subscribe author on thread creation and post creation (idempotent)
- Use `INSERT ... ON CONFLICT DO NOTHING` — never SELECT then INSERT

---

## WebSocket

- Endpoint: `GET /ws` (auth via `accessToken` httpOnly cookie)
- Close with code 4001 if auth cookie invalid or missing
- `ConnectionManager`: `Map<userId, Set<WebSocket>>` — Set because user may have multiple tabs
- Send unread count immediately on connect: `{ type: 'notification_count', count: N }`
- Heartbeat: ping every 30s, terminate sockets that don't respond
- Clear heartbeat interval on fastify close hook

---

## Reactions

### Key decisions

- Reactions on **posts only** — not threads
- One reaction per user per post — changing type = UPDATE, not new INSERT
- Reaction triggers notification to post author only on **new** reaction, not on type change
- Cannot react to own post
- Banned users cannot react

### ReactionType enum

```typescript
export enum ReactionType {
  LIKE = 'like',
  HEART = 'heart',
  FIRE = 'fire',
  THINKING = 'thinking',
  LAUGH = 'laugh',
}
```

### DB Schema

```sql
post_reactions
  id uuid, post_id references posts,
  user_id references users,
  type enum('like','heart','fire','thinking','laugh'),
  created_at timestamp
  UNIQUE (post_id, user_id)   -- enforced at DB level, one row per user per post
  INDEX on post_id, user_id
```

### IReactionRepository

```typescript
interface IReactionRepository {
  findByPostAndUser(postId: string, userId: string): Promise<Reaction | null>;
  upsert(postId: string, userId: string, type: ReactionType): Promise<Reaction>;
  delete(postId: string, userId: string): Promise<void>;
  getSummary(postId: string, userId?: string): Promise<ReactionSummary>;
  getSummaryMany(postIds: string[], userId?: string): Promise<Map<string, ReactionSummary>>;
}

type ReactionSummary = {
  counts: Record<ReactionType, number>; // { like: 5, heart: 2, fire: 0, ... }
  userReaction: ReactionType | null; // current user's reaction, null if not reacted
};
```

### DrizzleReactionRepository

- `upsert`: `INSERT ... ON CONFLICT (post_id, user_id) DO UPDATE SET type = EXCLUDED.type`
- `getSummaryMany`: single `GROUP BY` query for all postIds — **never N+1**
  Returns `Map<string, ReactionSummary>`

### PostWithMeta — updated

```typescript
type PostWithMeta = Post & {
  author: PublicUser;
  quotes: PostQuote[];
  reactions: ReactionSummary; // ← added
};
```

### GetThreadUseCase — no N+1

```typescript
// After fetching posts — ONE query for all reaction summaries
const reactionMap = await reactionRepository.getSummaryMany(postIds, requesterId);
posts.map((post) => ({ ...post, reactions: reactionMap.get(post.id) ?? emptyReactionSummary() }));
```

### ReactToPostUseCase logic

```
1. assertCanWrite(requesterId)
2. Find post — NotFoundError if missing or deleted
3. ForbiddenError if post.authorId === requesterId (no self-reactions)
4. findByPostAndUser BEFORE upsert — detect new vs type change
5. upsert reaction
6. If previous was null (new reaction) → notifyReaction()
   If previous existed (type change) → no notification
7. Return updated ReactionSummary
```

### RemoveReactionUseCase logic

```
1. findByPostAndUser — NotFoundError if no existing reaction
2. Verify reaction.userId === requesterId
3. delete
4. Return updated ReactionSummary
```

### INotificationService addition

```typescript
notifyReaction(dto: ReactionNotificationDTO): Promise<void>

type ReactionNotificationDTO = {
  recipientId: string
  reactorId: string
  postId: string
  threadId: string
  type: ReactionType
}
```

### Endpoints

```
POST   /api/v1/posts/:id/reactions   body: { type: ReactionType }  [authenticated]
DELETE /api/v1/posts/:id/reactions                                  [authenticated]
```

Single POST for both add and change — upsert handles both on backend.

### Frontend — Optimistic Updates

```typescript
// hooks/useReactToPost.ts — TanStack Query optimistic update pattern:
// onMutate  → cancel queries, snapshot previous, apply optimistic update to cache
// onError   → rollback via context.previous
// onSettled → always invalidateQueries to sync with server
```

---

## Error Handling

### Domain Errors — single file, all error types

```typescript
// src/domain/errors.ts

export enum ApplicationError {
  // 400
  BAD_REQUEST = 'BAD_REQUEST',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  // 401
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  // 403
  FORBIDDEN = 'FORBIDDEN',
  USER_BANNED = 'USER_BANNED',
  CSRF_MISMATCH = 'CSRF_MISMATCH',
  // 404
  NOT_FOUND = 'NOT_FOUND',
  // 409
  CONFLICT = 'CONFLICT',
  EMAIL_TAKEN = 'EMAIL_TAKEN',
  USERNAME_TAKEN = 'USERNAME_TAKEN',
  // 422
  THREAD_LOCKED = 'THREAD_LOCKED',
  QUOTED_POST_NOT_IN_THREAD = 'QUOTED_POST_NOT_IN_THREAD',
  // 500
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

// Symbol tag — avoids instanceof prototype chain bug, works across module boundaries
const APP_ERROR_TAG = Symbol('AppError');

export class AppError extends Error {
  readonly [APP_ERROR_TAG] = true;

  constructor(
    public readonly code: ApplicationError,
    message: string,
    public readonly meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  // Use this instead of instanceof — always reliable
  static isAppError(error: unknown): error is AppError {
    return typeof error === 'object' && error !== null && APP_ERROR_TAG in error;
  }
}

// Convenience subclasses
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(ApplicationError.NOT_FOUND, message);
  }
}
export class ForbiddenError extends AppError {
  constructor(message: string, meta?: Record<string, unknown>) {
    super(ApplicationError.FORBIDDEN, message, meta);
  }
}
export class BannedError extends AppError {
  constructor(reason: string, expiresAt: Date | null) {
    super(ApplicationError.USER_BANNED, 'User is banned', { reason, expiresAt });
  }
}
export class ConflictError extends AppError {
  constructor(
    code:
      | ApplicationError.CONFLICT
      | ApplicationError.EMAIL_TAKEN
      | ApplicationError.USERNAME_TAKEN,
    message: string,
  ) {
    super(code, message);
  }
}
export class ValidationError extends AppError {
  constructor(
    code:
      | ApplicationError.VALIDATION_ERROR
      | ApplicationError.THREAD_LOCKED
      | ApplicationError.QUOTED_POST_NOT_IN_THREAD,
    message: string,
  ) {
    super(code, message);
  }
}
export class UnauthorizedError extends AppError {
  constructor(
    code: ApplicationError.UNAUTHORIZED | ApplicationError.INVALID_TOKEN,
    message: string,
  ) {
    super(code, message);
  }
}
```

### Global Error Handler (in main.ts)

```typescript
const HTTP_STATUS: Record<ApplicationError, number> = {
  [ApplicationError.BAD_REQUEST]: 400,
  [ApplicationError.VALIDATION_ERROR]: 422,
  [ApplicationError.UNAUTHORIZED]: 401,
  [ApplicationError.INVALID_TOKEN]: 401,
  [ApplicationError.FORBIDDEN]: 403,
  [ApplicationError.USER_BANNED]: 403,
  [ApplicationError.CSRF_MISMATCH]: 403,
  [ApplicationError.NOT_FOUND]: 404,
  [ApplicationError.CONFLICT]: 409,
  [ApplicationError.EMAIL_TAKEN]: 409,
  [ApplicationError.USERNAME_TAKEN]: 409,
  [ApplicationError.THREAD_LOCKED]: 422,
  [ApplicationError.QUOTED_POST_NOT_IN_THREAD]: 422,
  [ApplicationError.INTERNAL_ERROR]: 500,
};

app.setErrorHandler((error, request, reply) => {
  if (AppError.isAppError(error)) {
    const status = HTTP_STATUS[error.code] ?? 500;
    return reply.code(status).send({
      error: error.message,
      code: error.code,
      ...(error.meta && { meta: error.meta }),
    });
  }
  if (error.validation) {
    return reply.code(400).send({ error: 'Invalid request', code: ApplicationError.BAD_REQUEST });
  }
  request.log.error({ error }, 'Unhandled error');
  return reply
    .code(500)
    .send({ error: 'Internal server error', code: ApplicationError.INTERNAL_ERROR });
});
```

### Rules

- ALL error types defined in `src/domain/errors.ts` — no new error files
- ALWAYS use `AppError.isAppError()` — never `instanceof AppError`
- Adding new error type: add to enum → add to HTTP_STATUS → TypeScript will warn if HTTP_STATUS is incomplete
- Use `meta` field for extra data: `new BannedError(reason, expiresAt)` → meta: { reason, expiresAt }
- Do NOT map errors to HTTP codes in use-cases — only in global error handler

- **Notifications (current — MVP):** `createMany` bulk insert, then fire-and-forget WebSocket sends
- **Notifications (production path):** replace WebSocketNotificationService with
  BullMQ-based queue worker — use-cases remain completely unchanged
- **Do NOT add BullMQ now** — premature optimization
- Future: BullMQ + Redis, process subscribers in batches of 50 with delay between batches

---

## Commands

```bash
docker-compose up                        # start all services
cd backend && npm run dev                # backend hot reload
cd backend && npm test                   # run tests
cd backend && npm run db:push            # dev only
cd backend && npm run db:migrate         # production
cd backend && npm run db:studio          # Drizzle Studio
cd frontend && npm run dev               # frontend dev server
npm run lint                             # lint
```

---

## API Conventions

- Base path: `/api/v1/`
- Auth: `accessToken` httpOnly cookie (no `Authorization` header)
- Pagination: `?page=1&limit=20` (default 20, max 100)
- Error format: `{ error: string, code: string }`
- Success: `{ data: T }` or `{ data: T[], meta: { total, page, limit } }`
- Endpoints marked `[public]` do not require auth

### Full Route List

```
-- Auth
POST   /api/v1/auth/register              [public]
POST   /api/v1/auth/login                 [public]
POST   /api/v1/auth/refresh               [public]
POST   /api/v1/auth/verify-email          [public]
POST   /api/v1/auth/resend-verification   [public]
POST   /api/v1/auth/forgot-password       [public]
POST   /api/v1/auth/reset-password        [public]
GET    /api/v1/me
GET    /api/v1/account
GET    /api/v1/account/subscriptions
DELETE /api/v1/auth/logout

-- Categories & Threads
GET    /api/v1/categories                 [public]
POST   /api/v1/categories                 [admin only]
PATCH  /api/v1/categories/:id             [admin only]
GET    /api/v1/categories/:slug/threads   [public, paginated, pinned first]
POST   /api/v1/threads
GET    /api/v1/threads/:id                [public, paginated posts]
DELETE /api/v1/threads/:id

-- Posts
POST   /api/v1/threads/:id/posts
PATCH  /api/v1/posts/:id                  [author only]
DELETE /api/v1/posts/:id                  [author or moderator]

-- Subscriptions
POST   /api/v1/threads/:id/subscribe
DELETE /api/v1/threads/:id/subscribe

-- Reports
POST   /api/v1/posts/:id/report

-- Notifications
GET    /api/v1/notifications              [paginated]
GET    /api/v1/notifications/unread-count
PATCH  /api/v1/notifications/read-all
PATCH  /api/v1/notifications/:id/read

-- Moderation (moderator — own categories only, admin sees all)
GET    /api/v1/moderation/reports
GET    /api/v1/moderation/reports/:id
POST   /api/v1/moderation/reports/:id/resolve
POST   /api/v1/moderation/reports/:id/dismiss
PATCH  /api/v1/moderation/threads/:id/lock
PATCH  /api/v1/moderation/threads/:id/unlock
PATCH  /api/v1/moderation/threads/:id/pin
PATCH  /api/v1/moderation/threads/:id/unpin

-- Admin only
POST   /api/v1/moderation/users/:id/ban
POST   /api/v1/moderation/users/:id/unban
GET    /api/v1/moderation/users/:id/bans
POST   /api/v1/moderation/roles/assign
DELETE /api/v1/moderation/roles/revoke

-- WebSocket
WS     /ws
```

---

## Validation (Fastify JSON Schema)

- All inputs validated via **Fastify JSON Schema** — not zod, not joi
- **Never trust client-provided userId** — always use `request.user.id` from JWT

### Key limits

- Post content: minLength 1, maxLength 10000
- Thread title: minLength 3, maxLength 255
- quote_ids: array of uuid, maxItems 5
- Report reason: minLength 10, maxLength 1000
- Ban reason: minLength 10, maxLength 500

---

## Dependency Injection

Manual DI in `src/bootstrap/*.ts` (wired in `main.ts`) — no DI containers (no InversifyJS, no tsyringe).

```typescript
const db = drizzle(postgres(connectionString));
const connectionManager = new ConnectionManager();
const notificationRepository = new DrizzleNotificationRepository(db);
const notificationService = new WebSocketNotificationService(
  connectionManager,
  notificationRepository,
);
const permissionService = new PermissionService();
const uow = new DrizzleUnitOfWork(db);

const createPostUseCase = new CreatePostUseCase(uow, notificationService);
const createThreadUseCase = new CreateThreadUseCase(uow, notificationService);
const deletePostUseCase = new DeletePostUseCase(
  postRepository,
  userRoleRepository,
  permissionService,
  notificationService,
);

app.register(threadRoutes, { createThreadUseCase });
app.register(postRoutes, { createPostUseCase, deletePostUseCase });
```

---

## Testing

- **Unit tests:** use-cases with mocked repositories (vitest)
- **Integration tests:** `fastify.inject()` with real DB in Docker
- Every use-case must have unit tests before route is created
- `PermissionService` has dedicated unit tests for all permission combinations

### Mock pattern for IUnitOfWork

```typescript
const mockUow: IUnitOfWork = {
  postRepository: { create: vi.fn(), findById: vi.fn() },
  threadRepository: { findById: vi.fn() },
  run: async (work) => work(mockUow),
};
```

---

## Conventions

- TypeScript strict mode, no `any`
- snake_case in DB, camelCase in TypeScript
- Named exports only — no default exports
- One use-case per file: `CreatePostUseCase.ts`
- Repository interfaces prefixed with `I`
- Soft deletes: filter `deleted_at IS NULL` by default in all repository methods
  Exception: `findByThread` accepts `includeDeleted?: boolean` for moderators
- Throw typed domain errors: `NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`
  Map to HTTP codes in route error handler — not in use-cases

---

## Frontend

### Stack

- **React + Vite** (no Next.js)
- **React Router v6** — client-side routing with nested routes
- **TanStack Query v5** — all server state (threads, posts, notifications)
- **Zustand** — client-side state only (auth, WebSocket, unread count)
- **axios** — HTTP client with interceptors for JWT refresh
- **shadcn/ui + Tailwind CSS** — UI components
- **react-markdown** — post content rendering

### Folder Structure

```
frontend/src/
├── api/                    # axios instance + feature API modules
│   ├── client.ts           # axios with interceptors
│   ├── auth.api.ts
│   ├── threads.api.ts
│   ├── posts.api.ts
│   ├── moderation.api.ts
│   ├── notifications.api.ts
│   └── types.ts
│
├── hooks/                  # feature hooks / mutation helpers
│   ├── useLogout.ts
│   ├── usePostReaction.ts
│   └── useThreadSubscription.ts
│
├── store/                  # Zustand stores (client state only)
│   ├── authStore.ts        # user, activeBan, permissions
│   ├── wsStore.ts          # WebSocket connection, status, reconnect
│   ├── notificationStore.ts # unreadCount only — list is in TanStack Query
│   └── use*.ts             # selector/access helper hooks
│
├── components/
│   ├── ui/                 # shadcn components — DO NOT modify
│   ├── layout/             # Header, Sidebar, AppLayout
│   ├── thread/             # ThreadCard, ThreadList, ThreadHeader
│   ├── post/               # PostCard, PostEditor, QuoteBlock
│   └── notification/       # NotificationCard + per-type renderers
│
├── pages/
│   ├── HomePage.tsx
│   ├── CategoryPage.tsx
│   ├── ThreadPage.tsx
│   ├── AccountPage.tsx
│   ├── NotificationsPage.tsx
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── VerifyEmailPage.tsx
│   ├── ResendVerificationPage.tsx
│   ├── ForgotPasswordPage.tsx
│   ├── ResetPasswordPage.tsx
│   ├── admin/
│   │   ├── CategoriesAdminPage.tsx
│   │   └── RolesAdminPage.tsx
│   └── moderation/
│       ├── ReportsPage.tsx
│       ├── ReportDetailsPage.tsx
│       └── BanPage.tsx
│
├── schemas/                # Zod schemas (frontend only)
├── interfaces/             # shared UI interfaces
├── types/                  # frontend-only types
│
├── lib/
│   ├── queryClient.ts      # TanStack Query config
│   ├── queryKeys.ts        # centralized query keys
│   └── utils.ts            # shadcn cn() utility
│
└── main.tsx
```

### State Management Rules

- **Server data** (threads, posts, notifications list) → TanStack Query ONLY
- **Client state** (auth, WebSocket, unread count) → Zustand ONLY
- **UI state** (modals, forms) → useState ONLY
- Never store server data in Zustand
- Never use TanStack Query for purely client-side state

### Query Keys — always use centralized queryKeys.ts

```typescript
export const queryKeys = {
  threads: {
    byCategory: (slug: string, page: number) => ['threads', slug, page],
    all: (slug: string) => ['threads', slug],
  },
  posts: {
    byThread: (threadId: string, page: number) => ['posts', threadId, page],
    all: (threadId: string) => ['posts', threadId],
  },
  notifications: {
    list: (page: number) => ['notifications', page],
    unreadCount: () => ['notifications', 'unread-count'],
  },
};
```

### axios Client

- Base URL from `VITE_API_URL` env variable
- `withCredentials: true` on all requests — required for cookies cross-origin
- Request interceptor: read `csrfToken` cookie via `js-cookie` → add `X-CSRF-Token` header on non-safe methods
- App bootstrap: call `GET /me` once in `AppLayout` to hydrate auth state
- Response interceptor: on 401 from regular API requests → call `POST /auth/refresh` (cookies sent automatically) → retry original request → on failure clear auth state
- Set `_retry` flag on config to prevent infinite retry loop
- **Never read tokens from localStorage** — cookies are handled by browser automatically

### Zustand authStore

Stores only session data — NO tokens:

```typescript
interface AuthStore {
  user: PublicUser | null
  activeBan: { reason: string, expiresAt: Date | null } | null
  permissions: {
    isAdmin: boolean
    moderatorCategoryIds: string[]
  }
  setAuth: (data: { user: PublicUser, activeBan: ..., permissions: ... }) => void
  clearAuth: () => void
}
```

Server logout lives in a dedicated hook (`useLogout`) that:

- calls `DELETE /auth/logout`
- disconnects WebSocket
- clears auth-related client state
- redirects to `/login`

### TanStack Query Config

- `staleTime`: threads 30s, posts 10s, notifications 60s
- `placeholderData: keepPreviousData` on paginated queries — prevents flash on page change
- `retry: 1` — don't hammer the server on errors

### Forms

- **React Hook Form + Zod** for all forms — no other form libraries
- Zod schemas in `src/schemas/` — frontend only (backend uses Fastify JSON Schema)
- Server field errors → `form.setError(field, { message })` after catching mutation error
- Form-level errors → `<FormError error={mutation.error} />` above submit button

### Error Handling

Three levels:

**Field errors (422)** — shown under each input via `form.setError`
**Form errors (400, 403, 409)** — shown via `<FormError />` using shadcn Alert destructive
**Global errors (500, network)** — shown via `toast.error()` using sonner, handled in axios interceptor

```typescript
// src/utils/errors.ts
// isApiError(error) — type guard
// extractApiError(error) — extracts ApiError from axios error
// getErrorMessage(error) — maps error codes to Ukrainian user-friendly messages
// codes: EMAIL_TAKEN, USERNAME_TAKEN, UNAUTHORIZED, INVALID_TOKEN,
//        USER_BANNED, THREAD_LOCKED, CONFLICT, NOT_FOUND, FORBIDDEN
```

Add `<Toaster />` from sonner to `main.tsx`.
In axios response interceptor: on 500 or network error → `toast.error('Помилка сервера. Спробуй пізніше.')`.

### Modals

- **No global modal store** — each component manages its own modal state via `useState`
- `ConfirmModal` is a pure presentational component: props `open`, `message`, `isPending`, `onConfirm`, `onClose`
- Block Dialog close while `isPending`: `onOpenChange={(o) => !o && !isPending && onClose()}`
- Close modal only on `onSuccess` — never immediately on submit

```tsx
// Pattern used everywhere:
const [open, setOpen] = useState(false)
const mutation = useSomeMutation()

<Button onClick={() => setOpen(true)}>Дія</Button>
<ConfirmModal
  open={open}
  message="Підтвердити дію?"
  isPending={mutation.isPending}
  onConfirm={() => mutation.mutate(data, { onSuccess: () => setOpen(false) })}
  onClose={() => setOpen(false)}
/>
```

### Routing Structure

```tsx
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />

  <Route element={<AppLayout />}>
    {' '}
    {/* Header + WebSocket init */}
    <Route index element={<HomePage />} />
    <Route path="/c/:slug" element={<CategoryPage />} />
    <Route path="/t/:id" element={<ThreadPage />} />
    <Route element={<ProtectedRoute />}>
      {' '}
      {/* redirect to /login if no user */}
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route element={<ModeratorRoute />}>
        {' '}
        {/* redirect if not moderator */}
        <Route path="/moderation/reports" element={<ReportsPage />} />
      </Route>
      <Route element={<AdminRoute />}>
        {' '}
        {/* redirect if not admin */}
        <Route path="/moderation/users/:id/ban" element={<BanPage />} />
      </Route>
    </Route>
  </Route>
</Routes>
```

### WebSocket (wsStore)

- Connect in `AppLayout` useEffect when `authStore.user` is present (after `/me` bootstrap or login)
- Disconnect on logout or unmount
- On message → `handleWsMessage()` dispatches to correct handler:
  - `new_post` → invalidate `queryKeys.posts.all(threadId)`
  - `thread_locked` → invalidate `queryKeys.threads.all(threadId)`
  - `notification_count` → `notificationStore.setUnreadCount()`
  - `quote | moderation | report_*` → invalidate notifications list + increment unread count
- Auto-reconnect on unexpected close with exponential backoff (max 30s)
- DO NOT reconnect if close code is 1000 (intentional)

### Banned User UI

- `authStore` stores `activeBan: { reason, expiresAt } | null` from login response
- If `activeBan !== null`: hide reply/create buttons, show ban notice banner
- Backend still enforces ban — frontend is UX only

### Environment Variables

```
VITE_API_URL=http://localhost:3000/api/v1
VITE_WS_URL=ws://localhost:3000
```

---

## Infrastructure

### Local Development (docker-compose)

Three services: `postgres`, `backend`, `frontend`.

Key rules:

- `postgres` has healthcheck — backend waits via `depends_on: condition: service_healthy`
- `node_modules` in anonymous volumes — never mounted from host
- Backend hot-reload: `tsx watch src/main.ts`
- Frontend hot-reload: Vite dev server

```yaml
# docker-compose.yml structure
postgres: image postgres:16-alpine, port 5432, persistent named volume
backend: Dockerfile.dev, port 3000, mounts ./backend, env from .env
frontend: Dockerfile.dev, port 5173, mounts ./frontend, env from .env
```

### Useful Commands

```bash
docker-compose up                          # start all
docker-compose up --build                  # rebuild after Dockerfile changes
docker-compose down -v                     # stop + delete volumes (reset DB)
docker-compose logs -f backend             # follow backend logs
docker-compose exec backend npm run db:migrate
```

### Logging

- Fastify built-in pino logger — enabled in `fastify({ logger: { ... } })`
- `development`: pino-pretty transport (human readable)
- `production`: plain JSON (compatible with any log aggregator)
- `ILogger` interface in `src/domain/services/ILogger.ts` — for business events in use-cases
- `PinoLogger` implements `ILogger` in infrastructure
- Log level: `debug` in dev, `info` in prod
- 500 errors logged via `request.log.error` in global error handler

### Health Check

```
GET /health — public endpoint
Returns: { status: 'ok', db: 'ok', uptime: number }
Returns 503 if DB is unreachable
Used by uptime monitors and docker healthcheck
```

### Monitoring (MVP)

- **Uptime Robot** or **Better Uptime** — free, pings `/health` every 5 min, email alert on down
- **Sentry** — error tracking, free plan (5000 errors/month)
  - `@sentry/node` on backend, `@sentry/react` on frontend
  - DSN via env: `SENTRY_DSN` and `VITE_SENTRY_DSN`
- **Docker logs** — sufficient for VPS, `docker-compose logs -f`

### Backups

- `pg_dump` daily at 3am via cron
- Keep 7 days locally, delete older via `find ... -mtime +7 -delete`
- Upload to **Backblaze B2** or S3 (B2 is cheaper: $0.006/GB)
- Restore: `gunzip -c backup.sql.gz | docker-compose exec -T postgres psql -U $USER $DB`

```bash
# crontab entry
0 3 * * * /path/to/scripts/backup.sh >> /var/log/backup.log 2>&1
```

### Required .env additions

```
SENTRY_DSN=           # backend error tracking
NODE_ENV=             # development | production
```

---

```yaml
postgres: port 5432, persistent volume
backend: port 3000, hot-reload via tsx watch
frontend: port 5173, Vite dev server
```

### Required .env variables

```
DATABASE_URL=
JWT_ACCESS_SECRET=        # stable — changing this invalidates all active sessions
COOKIE_SECRET=            # for @fastify/cookie signing
FRONTEND_URL=             # for CORS — never use '*' with credentials: true
POSTGRES_USER=
POSTGRES_PASSWORD=
POSTGRES_DB=
```

All secrets via `.env` — never hardcoded, never committed to git.
