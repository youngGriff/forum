import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Db } from '../db';
import { mutedCategories, mutedThreads, notificationPreferences, users } from '../db/schema';
import {
  FilterNotificationRecipientsInput,
  INotificationPreferencesRepository,
} from '../../domain/repositories/INotificationPreferencesRepository';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationPreferences,
  NotificationType,
} from '../../domain/types/NotificationPreferences';

const preferenceColumnByType: Record<
  NotificationType,
  keyof typeof notificationPreferences.$inferSelect
> = {
  new_post: 'newPost',
  thread_locked: 'threadLocked',
  quote: 'quote',
  mention: 'mention',
  moderation: 'moderation',
  report_received: 'reportReceived',
  report_resolved: 'reportResolved',
  reaction: 'reaction',
};

const toPreferences = (
  row: Partial<typeof notificationPreferences.$inferSelect> | undefined,
): NotificationPreferences => ({
  newPost: row?.newPost ?? DEFAULT_NOTIFICATION_PREFERENCES.newPost,
  threadLocked: row?.threadLocked ?? DEFAULT_NOTIFICATION_PREFERENCES.threadLocked,
  quote: row?.quote ?? DEFAULT_NOTIFICATION_PREFERENCES.quote,
  mention: row?.mention ?? DEFAULT_NOTIFICATION_PREFERENCES.mention,
  moderation: row?.moderation ?? DEFAULT_NOTIFICATION_PREFERENCES.moderation,
  reportReceived: row?.reportReceived ?? DEFAULT_NOTIFICATION_PREFERENCES.reportReceived,
  reportResolved: row?.reportResolved ?? DEFAULT_NOTIFICATION_PREFERENCES.reportResolved,
  reaction: row?.reaction ?? DEFAULT_NOTIFICATION_PREFERENCES.reaction,
});

export class DrizzleNotificationPreferencesRepository implements INotificationPreferencesRepository {
  constructor(private readonly db: Db) {}

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    const row = await this.db.query.notificationPreferences.findFirst({
      where: eq(notificationPreferences.userId, userId),
    });

    return toPreferences(row);
  }

  async updatePreferences(
    userId: string,
    patch: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> {
    const updatedAt = new Date();
    const values = {
      userId,
      ...(patch.newPost !== undefined ? { newPost: patch.newPost } : {}),
      ...(patch.threadLocked !== undefined ? { threadLocked: patch.threadLocked } : {}),
      ...(patch.quote !== undefined ? { quote: patch.quote } : {}),
      ...(patch.mention !== undefined ? { mention: patch.mention } : {}),
      ...(patch.moderation !== undefined ? { moderation: patch.moderation } : {}),
      ...(patch.reportReceived !== undefined ? { reportReceived: patch.reportReceived } : {}),
      ...(patch.reportResolved !== undefined ? { reportResolved: patch.reportResolved } : {}),
      ...(patch.reaction !== undefined ? { reaction: patch.reaction } : {}),
      updatedAt,
    };

    const rows = await this.db
      .insert(notificationPreferences)
      .values(values)
      .onConflictDoUpdate({
        target: notificationPreferences.userId,
        set: {
          ...(patch.newPost !== undefined ? { newPost: patch.newPost } : {}),
          ...(patch.threadLocked !== undefined ? { threadLocked: patch.threadLocked } : {}),
          ...(patch.quote !== undefined ? { quote: patch.quote } : {}),
          ...(patch.mention !== undefined ? { mention: patch.mention } : {}),
          ...(patch.moderation !== undefined ? { moderation: patch.moderation } : {}),
          ...(patch.reportReceived !== undefined ? { reportReceived: patch.reportReceived } : {}),
          ...(patch.reportResolved !== undefined ? { reportResolved: patch.reportResolved } : {}),
          ...(patch.reaction !== undefined ? { reaction: patch.reaction } : {}),
          updatedAt,
        },
      })
      .returning();

    return toPreferences(rows[0]);
  }

  async muteThread(userId: string, threadId: string): Promise<void> {
    await this.db
      .insert(mutedThreads)
      .values({ userId, threadId })
      .onConflictDoNothing({ target: [mutedThreads.userId, mutedThreads.threadId] });
  }

  async unmuteThread(userId: string, threadId: string): Promise<void> {
    await this.db
      .delete(mutedThreads)
      .where(and(eq(mutedThreads.userId, userId), eq(mutedThreads.threadId, threadId)));
  }

  async isThreadMuted(userId: string, threadId: string): Promise<boolean> {
    const row = await this.db.query.mutedThreads.findFirst({
      where: and(eq(mutedThreads.userId, userId), eq(mutedThreads.threadId, threadId)),
      columns: { id: true },
    });

    return Boolean(row);
  }

  async muteCategory(userId: string, categoryId: string): Promise<void> {
    await this.db
      .insert(mutedCategories)
      .values({ userId, categoryId })
      .onConflictDoNothing({ target: [mutedCategories.userId, mutedCategories.categoryId] });
  }

  async unmuteCategory(userId: string, categoryId: string): Promise<void> {
    await this.db
      .delete(mutedCategories)
      .where(and(eq(mutedCategories.userId, userId), eq(mutedCategories.categoryId, categoryId)));
  }

  async isCategoryMuted(userId: string, categoryId: string): Promise<boolean> {
    const row = await this.db.query.mutedCategories.findFirst({
      where: and(eq(mutedCategories.userId, userId), eq(mutedCategories.categoryId, categoryId)),
      columns: { id: true },
    });

    return Boolean(row);
  }

  async filterEligibleRecipients(input: FilterNotificationRecipientsInput): Promise<string[]> {
    const uniqueUserIds = Array.from(new Set(input.userIds));
    if (uniqueUserIds.length === 0) {
      return [];
    }

    const preferenceColumn = notificationPreferences[preferenceColumnByType[input.type]];
    const rows = await this.db
      .select({ userId: users.id })
      .from(users)
      .leftJoin(notificationPreferences, eq(notificationPreferences.userId, users.id))
      .leftJoin(
        mutedThreads,
        input.respectThreadMute && input.threadId
          ? and(eq(mutedThreads.userId, users.id), eq(mutedThreads.threadId, input.threadId))
          : sql`false`,
      )
      .leftJoin(
        mutedCategories,
        input.respectCategoryMute && input.categoryId
          ? and(
              eq(mutedCategories.userId, users.id),
              eq(mutedCategories.categoryId, input.categoryId),
            )
          : sql`false`,
      )
      .where(
        and(
          inArray(users.id, uniqueUserIds),
          sql`coalesce(${preferenceColumn}, true) = true`,
          input.respectThreadMute ? isNull(mutedThreads.id) : undefined,
          input.respectCategoryMute ? isNull(mutedCategories.id) : undefined,
        ),
      );

    return rows.map((row) => row.userId);
  }
}
