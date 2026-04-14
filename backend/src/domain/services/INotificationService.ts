import { ReactionType } from '../entities/Reaction';
import { PostWithMeta } from '../types/PostWithMeta';

export type ThreadSubscribersNotificationDTO = {
  threadId: string;
  categoryId: string;
  threadTitle: string;
  post?: PostWithMeta;
};

export type QuoteNotificationDTO = {
  recipientId: string;
  quotedById: string;
  quotedByUsername?: string;
  postId: string;
  threadId: string;
  categoryId: string;
  threadTitle?: string;
};

export type ModerationNotificationDTO = {
  recipientId: string;
  action: 'banned' | 'unbanned' | 'post_deleted';
  reason: string;
  expiresAt?: Date | null;
  threadId?: string;
  postId?: string;
  threadTitle?: string;
};

export type ReactionNotificationDTO = {
  recipientId: string;
  reactorId: string;
  reactorUsername: string;
  postId: string;
  threadId: string;
  categoryId: string;
  threadTitle: string;
  type: ReactionType;
};

export type ReportReceivedNotificationDTO = {
  reportId: string;
  threadId: string;
  postId: string;
  threadTitle: string;
};

export type MentionNotificationDTO = {
  recipientId: string;
  mentionedById: string;
  mentionedByUsername: string;
  postId: string;
  threadId: string;
  categoryId: string;
  threadTitle: string;
};

export type ReportResolvedNotificationDTO = {
  reporterId: string;
  reportId: string;
  outcome: 'resolved' | 'dismissed';
  threadId: string;
  postId: string;
  threadTitle: string;
};

export interface INotificationService {
  notifyThreadSubscribers(
    event: 'new_post' | 'thread_locked',
    dto: ThreadSubscribersNotificationDTO,
  ): Promise<void>;
  notifyQuote(dto: QuoteNotificationDTO): Promise<void>;
  notifyModeration(dto: ModerationNotificationDTO): Promise<void>;
  notifyReportReceived(moderatorIds: string[], dto: ReportReceivedNotificationDTO): Promise<void>;
  notifyReportResolved(dto: ReportResolvedNotificationDTO): Promise<void>;
  notifyReaction(dto: ReactionNotificationDTO): Promise<void>;
  notifyMentions(dtos: MentionNotificationDTO[]): Promise<void>;
}
