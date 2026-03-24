import { and, eq } from 'drizzle-orm';
import { Db } from '../db';
import { threadSubscriptions } from '../db/schema';
import { IThreadSubscriptionRepository } from '../../domain/repositories/IThreadSubscriptionRepository';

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
}
