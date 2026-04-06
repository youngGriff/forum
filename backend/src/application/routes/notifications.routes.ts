import { FastifyPluginAsync } from 'fastify';
import { GetNotificationsUseCase } from '../../domain/use-cases/notifications/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../../domain/use-cases/notifications/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../../domain/use-cases/notifications/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../../domain/use-cases/notifications/MarkNotificationReadUseCase';

export type NotificationsRoutesOptions = {
  getNotificationsUseCase: GetNotificationsUseCase;
  getUnreadNotificationCountUseCase: GetUnreadNotificationCountUseCase;
  markAllNotificationsReadUseCase: MarkAllNotificationsReadUseCase;
  markNotificationReadUseCase: MarkNotificationReadUseCase;
};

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
};
