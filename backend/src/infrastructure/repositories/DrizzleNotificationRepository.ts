import { and, count, desc, eq } from 'drizzle-orm';
import { Db } from '../db';
import { notifications, threadSubscriptions } from '../db/schema';
import {
  INotificationRepository,
  CreateNotificationDTO,
} from '../../domain/repositories/INotificationRepository';
import { Notification } from '../../domain/entities/Notification';
import { Pagination, PaginatedResult } from '../../domain/types/Pagination';
import { NotificationType } from '../../domain/types/NotificationPreferences';

export class DrizzleNotificationRepository implements INotificationRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateNotificationDTO): Promise<Notification> {
    const rows = await this.db
      .insert(notifications)
      .values({ userId: dto.userId, type: dto.type, payload: dto.payload })
      .returning();
    return rows[0] as Notification;
  }

  async createMany(dtos: CreateNotificationDTO[]): Promise<void> {
    if (dtos.length === 0) return;
    await this.db.insert(notifications).values(
      dtos.map((dto) => ({
        userId: dto.userId,
        type: dto.type,
        payload: dto.payload,
      })),
    );
  }

  async findByUser(
    userId: string,
    pagination: Pagination,
  ): Promise<PaginatedResult<Notification> & { unreadCount: number }> {
    const offset = (pagination.page - 1) * pagination.limit;

    const [rows, totalRows, unreadRows] = await Promise.all([
      this.db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(notifications)
        .where(eq(notifications.userId, userId)),
      this.db
        .select({ count: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false))),
    ]);

    return {
      items: rows as Notification[],
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: rows.length,
        offset,
      },
      unreadCount: Number(unreadRows[0]?.count ?? 0),
    };
  }

  async markAllRead(userId: string): Promise<void> {
    await this.db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  }

  async markAllReadByType(userId: string, type: NotificationType): Promise<void> {
    await this.db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.type, type)));
  }

  async markRead(id: string, userId: string): Promise<void> {
    await this.db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }

  async findThreadSubscribers(threadId: string): Promise<string[]> {
    const rows = await this.db
      .select({ userId: threadSubscriptions.userId })
      .from(threadSubscriptions)
      .where(eq(threadSubscriptions.threadId, threadId));
    return rows.map((row) => row.userId);
  }

  async countUnread(userId: string): Promise<number> {
    const rows = await this.db
      .select({ count: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return Number(rows[0]?.count ?? 0);
  }
}
