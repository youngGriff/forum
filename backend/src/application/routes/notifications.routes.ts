import { FastifyPluginAsync } from 'fastify';
import { GetNotificationsUseCase } from '../../domain/use-cases/notifications/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../../domain/use-cases/notifications/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../../domain/use-cases/notifications/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../../domain/use-cases/notifications/MarkNotificationReadUseCase';
import { GetNotificationPreferencesUseCase } from '../../domain/use-cases/notifications/GetNotificationPreferencesUseCase';
import { UpdateNotificationPreferencesUseCase } from '../../domain/use-cases/notifications/UpdateNotificationPreferencesUseCase';
import { MarkNotificationTypeReadUseCase } from '../../domain/use-cases/notifications/MarkNotificationTypeReadUseCase';
import { MuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications/MuteThreadNotificationsUseCase';
import { UnmuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications/UnmuteThreadNotificationsUseCase';
import { MuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications/MuteCategoryNotificationsUseCase';
import { UnmuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications/UnmuteCategoryNotificationsUseCase';
import { NotificationType } from '../../domain/types/NotificationPreferences';

export type NotificationsRoutesOptions = {
  getNotificationsUseCase: GetNotificationsUseCase;
  getUnreadNotificationCountUseCase: GetUnreadNotificationCountUseCase;
  markAllNotificationsReadUseCase: MarkAllNotificationsReadUseCase;
  markNotificationReadUseCase: MarkNotificationReadUseCase;
  getNotificationPreferencesUseCase: GetNotificationPreferencesUseCase;
  updateNotificationPreferencesUseCase: UpdateNotificationPreferencesUseCase;
  markNotificationTypeReadUseCase: MarkNotificationTypeReadUseCase;
  muteThreadNotificationsUseCase: MuteThreadNotificationsUseCase;
  unmuteThreadNotificationsUseCase: UnmuteThreadNotificationsUseCase;
  muteCategoryNotificationsUseCase: MuteCategoryNotificationsUseCase;
  unmuteCategoryNotificationsUseCase: UnmuteCategoryNotificationsUseCase;
};

const NOTIFICATION_TYPES: NotificationType[] = [
  'new_post',
  'thread_locked',
  'quote',
  'mention',
  'moderation',
  'report_received',
  'report_resolved',
  'reaction',
];

const toPagination = (query: { page?: number; limit?: number }) => {
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  return { page, limit };
};

export const notificationsRoutes: FastifyPluginAsync<NotificationsRoutesOptions> = async (
  fastify,
  options,
) => {
  fastify.get(
    '/notifications/preferences',
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const preferences = await options.getNotificationPreferencesUseCase.execute(request.user.id);
      return reply.send({ data: preferences });
    },
  );

  fastify.patch(
    '/notifications/preferences',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        body: {
          type: 'object',
          minProperties: 1,
          properties: {
            newPost: { type: 'boolean' },
            threadLocked: { type: 'boolean' },
            quote: { type: 'boolean' },
            mention: { type: 'boolean' },
            moderation: { type: 'boolean' },
            reportReceived: { type: 'boolean' },
            reportResolved: { type: 'boolean' },
            reaction: { type: 'boolean' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const preferences = await options.updateNotificationPreferencesUseCase.execute({
        userId: request.user.id,
        ...(request.body as Record<string, boolean>),
      });

      return reply.send({ data: preferences });
    },
  );

  fastify.get(
    '/notifications',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      const result = await options.getNotificationsUseCase.execute({
        userId: request.user.id,
        pagination,
      });

      return reply.send({
        data: result.notifications,
        meta: {
          total: result.total,
          unreadCount: result.unreadCount,
          page: pagination.page,
          limit: pagination.limit,
        },
      });
    },
  );

  fastify.get(
    '/notifications/unread-count',
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const count = await options.getUnreadNotificationCountUseCase.execute(request.user.id);
      return reply.send({ data: { count } });
    },
  );

  fastify.patch(
    '/notifications/types/:type/read',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['type'],
          properties: {
            type: { type: 'string', enum: NOTIFICATION_TYPES },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { type } = request.params as { type: NotificationType };
      await options.markNotificationTypeReadUseCase.execute({
        userId: request.user.id,
        type,
      });
      return reply.send({ data: { read: true } });
    },
  );

  fastify.patch(
    '/notifications/read-all',
    { onRequest: [fastify.authenticate, fastify.csrfProtection] },
    async (request, reply) => {
      await options.markAllNotificationsReadUseCase.execute(request.user.id);
      return reply.send({ data: { read: true } });
    },
  );

  fastify.patch(
    '/notifications/:id/read',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      await options.markNotificationReadUseCase.execute({
        userId: request.user.id,
        notificationId: id,
      });
      return reply.send({ data: { read: true } });
    },
  );

  fastify.post(
    '/notifications/muted-threads/:threadId',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['threadId'],
          properties: {
            threadId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { threadId } = request.params as { threadId: string };
      await options.muteThreadNotificationsUseCase.execute(request.user.id, threadId);
      return reply.send({ data: { muted: true } });
    },
  );

  fastify.delete(
    '/notifications/muted-threads/:threadId',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['threadId'],
          properties: {
            threadId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { threadId } = request.params as { threadId: string };
      await options.unmuteThreadNotificationsUseCase.execute(request.user.id, threadId);
      return reply.send({ data: { muted: false } });
    },
  );

  fastify.post(
    '/notifications/muted-categories/:categoryId',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['categoryId'],
          properties: {
            categoryId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { categoryId } = request.params as { categoryId: string };
      await options.muteCategoryNotificationsUseCase.execute(request.user.id, categoryId);
      return reply.send({ data: { muted: true } });
    },
  );

  fastify.delete(
    '/notifications/muted-categories/:categoryId',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        params: {
          type: 'object',
          required: ['categoryId'],
          properties: {
            categoryId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { categoryId } = request.params as { categoryId: string };
      await options.unmuteCategoryNotificationsUseCase.execute(request.user.id, categoryId);
      return reply.send({ data: { muted: false } });
    },
  );
};
