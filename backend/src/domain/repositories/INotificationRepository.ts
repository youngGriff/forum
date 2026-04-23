import { Notification } from '../entities/Notification';
import { Pagination, PaginatedResult } from '../types/Pagination';
import { NotificationType } from '../types/NotificationPreferences';

export type CreateNotificationDTO = {
  userId: string;
  type: string;
  payload: Record<string, unknown>;
};

export interface INotificationRepository {
  create(dto: CreateNotificationDTO): Promise<Notification>;
  createMany(dtos: CreateNotificationDTO[]): Promise<void>;
  findByUser(
    userId: string,
    pagination: Pagination,
  ): Promise<PaginatedResult<Notification> & { unreadCount: number }>;
  markAllRead(userId: string): Promise<void>;
  markAllReadByType(userId: string, type: NotificationType): Promise<void>;
  markRead(id: string, userId: string): Promise<void>;
  findThreadSubscribers(threadId: string): Promise<string[]>;
  countUnread(userId: string): Promise<number>;
}
