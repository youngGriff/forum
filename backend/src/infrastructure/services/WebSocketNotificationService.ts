import {
  INotificationService,
  MentionNotificationDTO,
  ModerationNotificationDTO,
  QuoteNotificationDTO,
  ReactionNotificationDTO,
  ReportReceivedNotificationDTO,
  ReportResolvedNotificationDTO,
  ThreadSubscribersNotificationDTO,
} from '../../domain/services/INotificationService';
import { IRealtimeService } from '../../domain/services/IRealtimeService';
import { INotificationRepository } from '../../domain/repositories/INotificationRepository';
import { INotificationPreferencesRepository } from '../../domain/repositories/INotificationPreferencesRepository';
import { NotificationType } from '../../domain/types/NotificationPreferences';

type NotificationFilter = {
  threadId?: string;
  categoryId?: string;
  respectThreadMute?: boolean;
  respectCategoryMute?: boolean;
};

export class WebSocketNotificationService implements INotificationService {
  constructor(
    private readonly notificationRepository: INotificationRepository,
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
    private readonly realtimeService: IRealtimeService,
  ) {}

  async notifyThreadSubscribers(
    event: 'new_post' | 'thread_locked',
    dto: ThreadSubscribersNotificationDTO,
  ): Promise<void> {
    const subscribers = await this.notificationRepository.findThreadSubscribers(dto.threadId);
    const eligibleSubscribers =
      await this.notificationPreferencesRepository.filterEligibleRecipients({
        userIds: subscribers,
        type: event,
        threadId: dto.threadId,
        categoryId: dto.categoryId,
        respectThreadMute: true,
        respectCategoryMute: true,
      });
    const uniqueSubscribers = Array.from(new Set(eligibleSubscribers));
    if (uniqueSubscribers.length === 0) return;

    await this.notificationRepository.createMany(
      uniqueSubscribers.map((userId) => ({
        userId,
        type: event,
        payload:
          event === 'new_post' && dto.post
            ? {
                threadId: dto.threadId,
                threadTitle: dto.threadTitle,
                postId: dto.post.id,
                authorUsername: dto.post.author.username,
              }
            : {
                threadId: dto.threadId,
                threadTitle: dto.threadTitle,
              },
      })),
    );

    await Promise.all(
      uniqueSubscribers.map((userId) =>
        this.realtimeService.send({
          type: 'notification.created',
          payload: {
            userId,
            notificationType: event,
          },
        }),
      ),
    );
  }

  async notifyQuote(dto: QuoteNotificationDTO): Promise<void> {
    await this.notifyUser(
      dto.recipientId,
      'quote',
      {
        postId: dto.postId,
        threadId: dto.threadId,
        categoryId: dto.categoryId,
        quotedById: dto.quotedById,
        quotedByUsername: dto.quotedByUsername,
        threadTitle: dto.threadTitle,
      },
      {
        threadId: dto.threadId,
        categoryId: dto.categoryId,
        respectThreadMute: true,
        respectCategoryMute: true,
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
        threadId: dto.threadId,
        postId: dto.postId,
        threadTitle: dto.threadTitle,
      },
    );
  }

  async notifyReportReceived(
    moderatorIds: string[],
    dto: ReportReceivedNotificationDTO,
  ): Promise<void> {
    await this.notifyUsers(
      moderatorIds,
      'report_received',
      {
        reportId: dto.reportId,
        threadId: dto.threadId,
        postId: dto.postId,
        threadTitle: dto.threadTitle,
      },
      {
        respectThreadMute: false,
        respectCategoryMute: false,
      },
    );
  }

  async notifyReportResolved(dto: ReportResolvedNotificationDTO): Promise<void> {
    await this.notifyUser(
      dto.reporterId,
      'report_resolved',
      {
        reportId: dto.reportId,
        outcome: dto.outcome,
        threadId: dto.threadId,
        postId: dto.postId,
        threadTitle: dto.threadTitle,
      },
      {
        respectThreadMute: false,
        respectCategoryMute: false,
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
        categoryId: dto.categoryId,
        reactorId: dto.reactorId,
        reactorUsername: dto.reactorUsername,
        threadTitle: dto.threadTitle,
        type: dto.type,
      },
      {
        threadId: dto.threadId,
        categoryId: dto.categoryId,
        respectThreadMute: true,
        respectCategoryMute: true,
      },
    );
  }

  async notifyMentions(dtos: MentionNotificationDTO[]): Promise<void> {
    const uniqueDtos = Array.from(
      new Map(
        dtos.map((dto) => [`${dto.recipientId}:${dto.postId}`, dto] as const),
      ).values(),
    );

    if (uniqueDtos.length === 0) {
      return;
    }

    const mentionGroups = new Map<string, MentionNotificationDTO[]>();
    uniqueDtos.forEach((dto) => {
      const key = `${dto.threadId}:${dto.categoryId}`;
      const group = mentionGroups.get(key);
      if (group) {
        group.push(dto);
        return;
      }

      mentionGroups.set(key, [dto]);
    });

    const filteredDtos: MentionNotificationDTO[] = [];

    for (const group of mentionGroups.values()) {
      const [sample] = group;
      if (!sample) {
        continue;
      }

      const eligibleRecipientIds = new Set(
        await this.notificationPreferencesRepository.filterEligibleRecipients({
          userIds: group.map((dto) => dto.recipientId),
          type: 'mention',
          threadId: sample.threadId,
          categoryId: sample.categoryId,
          respectThreadMute: true,
          respectCategoryMute: true,
        }),
      );

      filteredDtos.push(
        ...group.filter((dto) => eligibleRecipientIds.has(dto.recipientId)),
      );
    }

    if (filteredDtos.length === 0) {
      return;
    }

    await this.notificationRepository.createMany(
      filteredDtos.map((dto) => ({
        userId: dto.recipientId,
        type: 'mention',
        payload: {
          postId: dto.postId,
          threadId: dto.threadId,
          categoryId: dto.categoryId,
          mentionedById: dto.mentionedById,
          mentionedByUsername: dto.mentionedByUsername,
          threadTitle: dto.threadTitle,
        },
      })),
    );

    await Promise.all(
      filteredDtos.map((dto) =>
        this.realtimeService.send({
          type: 'notification.created',
          payload: {
            userId: dto.recipientId,
            notificationType: 'mention',
          },
        }),
      ),
    );
  }

  private async notifyUsers(
    userIds: string[],
    type: NotificationType,
    payload: Record<string, unknown>,
    filter?: NotificationFilter,
  ) {
    const eligibleUsers = await this.notificationPreferencesRepository.filterEligibleRecipients({
      userIds,
      type,
      threadId: filter?.threadId,
      categoryId: filter?.categoryId,
      respectThreadMute: filter?.respectThreadMute,
      respectCategoryMute: filter?.respectCategoryMute,
    });
    const uniqueUsers = Array.from(new Set(eligibleUsers));
    if (uniqueUsers.length === 0) return;

    await this.notificationRepository.createMany(
      uniqueUsers.map((userId) => ({
        userId,
        type,
        payload,
      })),
    );

    await Promise.all(
      uniqueUsers.map((userId) =>
        this.realtimeService.send({
          type: 'notification.created',
          payload: {
            userId,
            notificationType: type,
          },
        }),
      ),
    );
  }

  private async notifyUser(
    userId: string,
    type: NotificationType,
    payload: Record<string, unknown>,
    filter?: NotificationFilter,
  ) {
    const eligible = await this.notificationPreferencesRepository.filterEligibleRecipients({
      userIds: [userId],
      type,
      threadId: filter?.threadId,
      categoryId: filter?.categoryId,
      respectThreadMute: filter?.respectThreadMute,
      respectCategoryMute: filter?.respectCategoryMute,
    });

    if (eligible.length === 0) {
      return;
    }

    await this.notificationRepository.create({
      userId,
      type,
      payload,
    });
    await this.realtimeService.send({
      type: 'notification.created',
      payload: {
        userId,
        notificationType: type,
      },
    });
  }
}
