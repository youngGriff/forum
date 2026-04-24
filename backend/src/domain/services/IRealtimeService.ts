import { PostWithMeta } from '../types/PostWithMeta';
import { NotificationType } from '../types/NotificationPreferences';

export type PostDeletedRealtimeDTO = {
  threadId: string;
  postId: string;
  deletedBy: string;
  reason?: string | null;
};

export interface IRealtimeService {
  publishNotificationCreated(userId: string, notificationType: NotificationType): Promise<void>;
  publishPostCreated(threadId: string, post: PostWithMeta): Promise<void>;
  publishPostUpdated(threadId: string, post: PostWithMeta): Promise<void>;
  publishPostDeleted(dto: PostDeletedRealtimeDTO): Promise<void>;
  publishThreadLocked(threadId: string): Promise<void>;
  publishThreadUnlocked(threadId: string): Promise<void>;
  publishThreadPinned(threadId: string): Promise<void>;
  publishThreadUnpinned(threadId: string): Promise<void>;
}
