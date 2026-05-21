import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { desc } from 'drizzle-orm';

export const roleEnum = pgEnum('role', ['admin', 'moderator', 'member']);
export const reportStatusEnum = pgEnum('report_status', ['open', 'resolved', 'dismissed']);
export const reactionTypeEnum = pgEnum('reaction_type', [
  'like',
  'heart',
  'fire',
  'thinking',
  'laugh',
]);
export const moderationAuditActionEnum = pgEnum('moderation_audit_action', [
  'thread_locked',
  'thread_unlocked',
  'thread_pinned',
  'thread_unpinned',
  'user_banned',
  'user_unbanned',
  'role_assigned',
  'role_revoked',
  'report_resolved',
  'report_dismissed',
  'report_note_added',
  'post_deleted',
  'post_restored',
  'thread_deleted',
  'thread_restored',
]);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 60 }).notNull(),
  avatarFileId: uuid('avatar_file_id').references((): AnyPgColumn => files.id, {
    onDelete: 'set null',
  }),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  deletedBy: uuid('deleted_by').references((): AnyPgColumn => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const files = pgTable(
  'files',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bucket: varchar('bucket', { length: 100 }).notNull(),
    storageKey: text('storage_key').notNull(),
    publicUrl: text('public_url').notNull(),
    type: integer('type').notNull(),
    originalName: varchar('original_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 255 }).notNull(),
    size: integer('size').notNull(),
    createdBy: uuid('created_by').references((): AnyPgColumn => users.id),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    bucketStorageKeyUnique: uniqueIndex('files_bucket_storage_key_unique').on(
      table.bucket,
      table.storageKey,
    ),
    createdByIdx: index('files_created_by_idx').on(table.createdBy),
  }),
);

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  description: text('description').notNull(),
  displayOrder: integer('display_order').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const userRoles = pgTable(
  'user_roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    categoryId: uuid('category_id').references(() => categories.id),
    role: roleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userCategoryUnique: uniqueIndex('user_roles_user_category_unique').on(
      table.userId,
      table.categoryId,
    ),
    oneAdminPerUser: uniqueIndex('user_roles_one_admin_per_user')
      .on(table.userId)
      .where(sql`category_id IS NULL`),
    userIdIdx: index('user_roles_user_id_idx').on(table.userId),
    moderatorCategoryRequired: check(
      'user_roles_moderator_category_required',
      sql`role <> 'moderator' OR category_id IS NOT NULL`,
    ),
  }),
);

export const threads = pgTable(
  'threads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    isPinned: boolean('is_pinned').notNull().default(false),
    isLocked: boolean('is_locked').notNull().default(false),
    viewCount: integer('view_count').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    deletedBy: uuid('deleted_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    categoryIdx: index('threads_category_id_idx').on(table.categoryId),
    authorIdx: index('threads_author_id_idx').on(table.authorId),
  }),
);

export const posts = pgTable(
  'posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    content: text('content').notNull(),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => threads.id),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    quoteIds: uuid('quote_ids')
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    deletedBy: uuid('deleted_by').references(() => users.id),
    deleteReason: text('delete_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    threadIdx: index('posts_thread_id_idx').on(table.threadId),
    authorIdx: index('posts_author_id_idx').on(table.authorId),
    contentSearchIdx: index('posts_content_search_idx').using(
      'gin',
      sql`to_tsvector('simple', ${table.content})`,
    ),
    contentTrgmIdx: index('posts_content_trgm_idx').using('gin', table.content.op('gin_trgm_ops')),
  }),
);

export const threadSubscriptions = pgTable(
  'thread_subscriptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => threads.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userThreadUnique: uniqueIndex('thread_subscriptions_user_thread_unique').on(
      table.userId,
      table.threadId,
    ),
    userThreadIdx: index('thread_subscriptions_user_thread_idx').on(table.userId, table.threadId),
  }),
);

export const savedPosts = pgTable(
  'saved_posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userPostUnique: uniqueIndex('saved_posts_user_post_unique').on(table.userId, table.postId),
    userPostIdx: index('saved_posts_user_post_idx').on(table.userId, table.postId),
  }),
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    type: varchar('type', { length: 50 }).notNull(),
    payload: jsonb('payload').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userReadIdx: index('notifications_user_is_read_idx').on(table.userId, table.isRead),
    userCreatedIdx: index('notifications_user_created_idx').on(table.userId, desc(table.createdAt)),
  }),
);

export const notificationPreferences = pgTable('notification_preferences', {
  userId: uuid('user_id')
    .notNull()
    .primaryKey()
    .references(() => users.id),
  newPost: boolean('new_post').notNull().default(true),
  threadLocked: boolean('thread_locked').notNull().default(true),
  quote: boolean('quote').notNull().default(true),
  mention: boolean('mention').notNull().default(true),
  moderation: boolean('moderation').notNull().default(true),
  reportReceived: boolean('report_received').notNull().default(true),
  reportResolved: boolean('report_resolved').notNull().default(true),
  reaction: boolean('reaction').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mutedThreads = pgTable(
  'muted_threads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => threads.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userThreadUnique: uniqueIndex('muted_threads_user_thread_unique').on(
      table.userId,
      table.threadId,
    ),
    userIdx: index('muted_threads_user_id_idx').on(table.userId),
    threadIdx: index('muted_threads_thread_id_idx').on(table.threadId),
  }),
);

export const mutedCategories = pgTable(
  'muted_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userCategoryUnique: uniqueIndex('muted_categories_user_category_unique').on(
      table.userId,
      table.categoryId,
    ),
    userIdx: index('muted_categories_user_id_idx').on(table.userId),
    categoryIdx: index('muted_categories_category_id_idx').on(table.categoryId),
  }),
);

export const bans = pgTable(
  'bans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    bannedBy: uuid('banned_by')
      .notNull()
      .references(() => users.id),
    reason: text('reason').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: uuid('revoked_by').references(() => users.id),
  },
  (table) => ({
    userIdx: index('bans_user_id_idx').on(table.userId),
    userRevokedIdx: index('bans_user_revoked_idx').on(table.userId, table.revokedAt),
  }),
);

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id),
    reason: text('reason').notNull(),
    status: reportStatusEnum('status').notNull().default('open'),
    resolvedBy: uuid('resolved_by').references(() => users.id),
    resolveNote: text('resolve_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    statusIdx: index('reports_status_idx').on(table.status),
    postIdx: index('reports_post_id_idx').on(table.postId),
    reporterIdx: index('reports_reporter_id_idx').on(table.reporterId),
  }),
);

export const reportNotes = pgTable(
  'report_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reportId: uuid('report_id')
      .notNull()
      .references(() => reports.id),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id),
    note: text('note').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    reportIdx: index('report_notes_report_id_idx').on(table.reportId),
    authorIdx: index('report_notes_author_user_id_idx').on(table.authorUserId),
  }),
);

export const moderationAuditLogs = pgTable(
  'moderation_audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    action: moderationAuditActionEnum('action').notNull(),
    actorUserId: uuid('actor_user_id')
      .notNull()
      .references(() => users.id),
    targetUserId: uuid('target_user_id').references(() => users.id),
    categoryId: uuid('category_id').references(() => categories.id),
    threadId: uuid('thread_id').references(() => threads.id),
    postId: uuid('post_id').references(() => posts.id),
    reportId: uuid('report_id').references(() => reports.id),
    metadata: jsonb('metadata')
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    actionIdx: index('moderation_audit_logs_action_idx').on(table.action),
    actorIdx: index('moderation_audit_logs_actor_user_id_idx').on(table.actorUserId),
    targetIdx: index('moderation_audit_logs_target_user_id_idx').on(table.targetUserId),
    categoryIdx: index('moderation_audit_logs_category_id_idx').on(table.categoryId),
    threadIdx: index('moderation_audit_logs_thread_id_idx').on(table.threadId),
    reportIdx: index('moderation_audit_logs_report_id_idx').on(table.reportId),
    createdAtIdx: index('moderation_audit_logs_created_at_idx').on(desc(table.createdAt)),
  }),
);

export const postReactions = pgTable(
  'post_reactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    type: reactionTypeEnum('type').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    postUserUnique: uniqueIndex('post_reactions_post_user_unique').on(table.postId, table.userId),
    postUserIdx: index('post_reactions_post_user_idx').on(table.postId, table.userId),
  }),
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tokenHashIdx: index('refresh_tokens_token_hash_idx').on(table.tokenHash),
    userIdIdx: index('refresh_tokens_user_id_idx').on(table.userId),
  }),
);

export const emailVerificationTokens = pgTable(
  'email_verification_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tokenHashIdx: index('email_verification_tokens_token_hash_idx').on(table.tokenHash),
    userIdIdx: index('email_verification_tokens_user_id_idx').on(table.userId),
  }),
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tokenHashIdx: index('password_reset_tokens_token_hash_idx').on(table.tokenHash),
    userIdIdx: index('password_reset_tokens_user_id_idx').on(table.userId),
  }),
);
