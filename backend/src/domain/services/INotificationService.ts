import { ReactionType } from '../entities/Reaction';
import { PostWithMeta } from '../types/PostWithMeta';

export type QuoteNotificationDTO = {
  recipientId: string;
  quotedById: string;
  postId: string;
  threadId: string;
};

export type ModerationNotificationDTO = {
  recipientId: string;
  action: 'banned' | 'unbanned' | 'post_deleted';
  reason: string;
  expiresAt?: Date | null;
};

export type ReactionNotificationDTO = {
  recipientId: string;
  reactorId: string;
  postId: string;
  threadId: string;
  type: ReactionType;
};

export interface INotificationService {
  notifyThreadSubscribers(
    event: 'new_post' | 'thread_locked',
    threadId: string,
    post?: PostWithMeta,
  ): Promise<void>;
  notifyQuote(dto: QuoteNotificationDTO): Promise<void>;
  notifyModeration(dto: ModerationNotificationDTO): Promise<void>;
  notifyReportReceived(moderatorIds: string[], reportId: string): Promise<void>;
  notifyReportResolved(
    reporterId: string,
    reportId: string,
    outcome: 'resolved' | 'dismissed',
  ): Promise<void>;
  notifyReaction(dto: ReactionNotificationDTO): Promise<void>;
}
