import { and, desc, eq, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { categories, files, threadSubscriptions, threads, users } from '../db/schema';
import { IThreadSubscriptionRepository } from '../../domain/repositories/IThreadSubscriptionRepository';
import { SubscribedThread } from '../../domain/types/SubscribedThread';
import { toUserAvatarPayload } from './userAvatarPayload';

export class DrizzleThreadSubscriptionRepository implements IThreadSubscriptionRepository {
  constructor(private readonly db: Db) {}

  async subscribe(userId: string, threadId: string): Promise<void> {
    await this.db
      .insert(threadSubscriptions)
      .values({ userId, threadId })
      .onConflictDoNothing({
        target: [threadSubscriptions.userId, threadSubscriptions.threadId],
      });
  }

  async unsubscribe(userId: string, threadId: string): Promise<void> {
    await this.db
      .delete(threadSubscriptions)
      .where(
        and(eq(threadSubscriptions.userId, userId), eq(threadSubscriptions.threadId, threadId)),
      );
  }

  async isSubscribed(userId: string, threadId: string): Promise<boolean> {
    const existing = await this.db.query.threadSubscriptions.findFirst({
      where: and(
        eq(threadSubscriptions.userId, userId),
        eq(threadSubscriptions.threadId, threadId),
      ),
      columns: {
        id: true,
      },
    });

    return Boolean(existing);
  }

  async findSubscribedThreads(userId: string, limit: number): Promise<SubscribedThread[]> {
    const rows = await this.db
      .select({
        id: threads.id,
        title: threads.title,
        isPinned: threads.isPinned,
        isLocked: threads.isLocked,
        viewCount: threads.viewCount,
        updatedAt: threads.updatedAt,
        subscribedAt: threadSubscriptions.createdAt,
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
        author: {
          id: users.id,
          username: users.username,
          avatarPublicUrl: files.publicUrl,
          avatarFileType: files.type,
        },
      })
      .from(threadSubscriptions)
      .innerJoin(threads, eq(threadSubscriptions.threadId, threads.id))
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .innerJoin(users, eq(threads.authorId, users.id))
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(eq(threadSubscriptions.userId, userId), isNull(threads.deletedAt)))
      .orderBy(desc(threadSubscriptions.createdAt))
      .limit(limit);

    return rows.map((row) => ({
      ...row,
      author: {
        id: row.author.id,
        username: row.author.username,
        avatar: toUserAvatarPayload(row.author.avatarFileType, row.author.avatarPublicUrl),
      },
    }));
  }
}
