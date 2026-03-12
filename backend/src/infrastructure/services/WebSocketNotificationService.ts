import {
  INotificationService,
  ModerationNotificationDTO,
  QuoteNotificationDTO,
  ReactionNotificationDTO,
} from '../../domain/services/INotificationService';
import { INotificationRepository } from '../../domain/repositories/INotificationRepository';
import { ConnectionManager } from '../websocket/ConnectionManager';
import { WsMessage } from '../../domain/types/WsMessage';
import { PostWithMeta } from '../../domain/types/PostWithMeta';

export class WebSocketNotificationService implements INotificationService {
  constructor(
    private readonly connectionManager: ConnectionManager,
    private readonly notificationRepository: INotificationRepository,
  ) {}

  async notifyThreadSubscribers(
    event: 'new_post' | 'thread_locked',
    threadId: string,
    post?: PostWithMeta,
  ): Promise<void> {
    const subscribers = await this.notificationRepository.findThreadSubscribers(threadId);
    const uniqueSubscribers = Array.from(new Set(subscribers));
    if (uniqueSubscribers.length === 0) return;

    await this.notificationRepository.createMany(
      uniqueSubscribers.map((userId) => ({
        userId,
        type: event,
        payload: { threadId },
      })),
    );

    const message: WsMessage =
      event === 'new_post' && post
        ? { type: 'new_post', threadId, post }
        : { type: event, threadId };

    uniqueSubscribers.forEach((userId) => this.connectionManager.send(userId, message));
  }

  async notifyQuote(dto: QuoteNotificationDTO): Promise<void> {
    await this.notifyUser(
      dto.recipientId,
      'quote',
      {
        postId: dto.postId,
        threadId: dto.threadId,
        quotedById: dto.quotedById,
      },
      {
        type: 'quote',
        postId: dto.postId,
        threadId: dto.threadId,
        quotedById: dto.quotedById,
      },
    );
  }

  async notifyModeration(dto: ModerationNotificationDTO): Promise<void> {
    await this.notifyUser(
      dto.recipientId,
      'moderation',
      {
        action: dto.action,
        reason: dto.reason,
        expiresAt: dto.expiresAt ?? null,
      },
      {
        type: 'moderation',
        action: dto.action,
        reason: dto.reason,
        expiresAt: dto.expiresAt ?? undefined,
      },
    );
  }

  async notifyReportReceived(moderatorIds: string[], reportId: string): Promise<void> {
    await this.notifyUsers(
      moderatorIds,
      'report_received',
      { reportId },
      {
        type: 'report_received',
        reportId,
      },
    );
  }

  async notifyReportResolved(
    reporterId: string,
    reportId: string,
    outcome: 'resolved' | 'dismissed',
  ): Promise<void> {
    await this.notifyUser(
      reporterId,
      'report_resolved',
      { reportId, outcome },
      {
        type: 'report_resolved',
        reportId,
        outcome,
      },
    );
  }

  async notifyReaction(dto: ReactionNotificationDTO): Promise<void> {
    await this.notifyUser(
      dto.recipientId,
      'reaction',
      {
        postId: dto.postId,
        threadId: dto.threadId,
        reactorId: dto.reactorId,
        type: dto.type,
      },
      {
        type: 'reaction',
        postId: dto.postId,
        threadId: dto.threadId,
        reactorId: dto.reactorId,
        reactionType: dto.type,
      },
    );
  }

  private async notifyUsers(
    userIds: string[],
    type: string,
    payload: Record<string, unknown>,
    message: WsMessage,
  ) {
    const uniqueUsers = Array.from(new Set(userIds));
    if (uniqueUsers.length === 0) return;

    await this.notificationRepository.createMany(
      uniqueUsers.map((userId) => ({
        userId,
        type,
        payload,
      })),
    );

    uniqueUsers.forEach((userId) => this.connectionManager.send(userId, message));
  }

  private async notifyUser(
    userId: string,
    type: string,
    payload: Record<string, unknown>,
    message: WsMessage,
  ) {
    await this.notificationRepository.create({
      userId,
      type,
      payload,
    });
    this.connectionManager.send(userId, message);
  }
}
