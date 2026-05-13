import { FastifyPluginAsync } from 'fastify';
import { GetReportsUseCase } from '../../domain/use-cases/reports';
import { ResolveReportUseCase } from '../../domain/use-cases/reports';
import { DismissReportUseCase } from '../../domain/use-cases/reports';
import { BanUserUseCase } from '../../domain/use-cases/moderation';
import { UnbanUserUseCase } from '../../domain/use-cases/moderation';
import { GetUserBansUseCase } from '../../domain/use-cases/moderation';
import { LockThreadUseCase } from '../../domain/use-cases/threads';
import { UnlockThreadUseCase } from '../../domain/use-cases/threads';
import { PinThreadUseCase } from '../../domain/use-cases/threads';
import { UnpinThreadUseCase } from '../../domain/use-cases/threads';
import { GetReportDetailsUseCase } from '../../domain/use-cases/reports';
import { AddReportNoteUseCase } from '../../domain/use-cases/reports';
import { AssignRoleUseCase } from '../../domain/use-cases/roles';
import { RevokeRoleUseCase } from '../../domain/use-cases/roles';
import { GetModerationAuditLogsUseCase } from '../../domain/use-cases/moderation';
import { RestoreThreadUseCase } from '../../domain/use-cases/threads';
import { RestorePostUseCase } from '../../domain/use-cases/posts';
import { createWriteRateLimit } from '../../infrastructure/rateLimit';

export type ModerationRoutesOptions = {
  getReportsUseCase: GetReportsUseCase;
  getReportDetailsUseCase: GetReportDetailsUseCase;
  resolveReportUseCase: ResolveReportUseCase;
  dismissReportUseCase: DismissReportUseCase;
  addReportNoteUseCase: AddReportNoteUseCase;
  banUserUseCase: BanUserUseCase;
  unbanUserUseCase: UnbanUserUseCase;
  getUserBansUseCase: GetUserBansUseCase;
  lockThreadUseCase: LockThreadUseCase;
  unlockThreadUseCase: UnlockThreadUseCase;
  pinThreadUseCase: PinThreadUseCase;
  unpinThreadUseCase: UnpinThreadUseCase;
  restoreThreadUseCase: RestoreThreadUseCase;
  restorePostUseCase: RestorePostUseCase;
  assignRoleUseCase: AssignRoleUseCase;
  revokeRoleUseCase: RevokeRoleUseCase;
  getModerationAuditLogsUseCase: GetModerationAuditLogsUseCase;
};

const toPagination = (query: { page?: number; limit?: number }) => {
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  return { page, limit };
};

export const moderationRoutes: FastifyPluginAsync<ModerationRoutesOptions> = async (
  fastify,
  options,
) => {
  const writeRateLimit = createWriteRateLimit(fastify);

  fastify.get(
    '/audit',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: [
                'thread_locked',
                'thread_unlocked',
                'thread_pinned',
                'thread_unpinned',
                'user_banned',
                'user_unbanned',
                'role_assigned',
                'role_revoked',
                'report_resolved',
                'report_dismissed',
                'report_note_added',
                'post_deleted',
                'post_restored',
                'thread_deleted',
                'thread_restored',
              ],
            },
            categoryId: { type: 'string', format: 'uuid' },
            reportId: { type: 'string', format: 'uuid' },
            threadId: { type: 'string', format: 'uuid' },
            targetUserId: { type: 'string', format: 'uuid' },
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { action, categoryId, reportId, threadId, targetUserId } = request.query as {
        action?:
          | 'thread_locked'
          | 'thread_unlocked'
          | 'thread_pinned'
          | 'thread_unpinned'
          | 'user_banned'
          | 'user_unbanned'
          | 'role_assigned'
          | 'role_revoked'
          | 'report_resolved'
          | 'report_dismissed'
          | 'report_note_added'
          | 'post_deleted'
          | 'post_restored'
          | 'thread_deleted'
          | 'thread_restored';
        categoryId?: string;
        reportId?: string;
        threadId?: string;
        targetUserId?: string;
      };
      const pagination = toPagination(request.query as { page?: number; limit?: number });

      const result = await options.getModerationAuditLogsUseCase.execute({
        requesterId: request.user.id,
        pagination,
        action,
        categoryId,
        reportId,
        threadId,
        targetUserId,
      });

      return reply.send({
        data: {
          items: result.items,
          pagination: {
            total: result.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {},
      });
    },
  );

  fastify.get(
    '/reports',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['open', 'resolved', 'dismissed'] },
            categoryId: { type: 'string', format: 'uuid' },
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { status, categoryId } = request.query as {
        status?: 'open' | 'resolved' | 'dismissed';
        categoryId?: string;
      };
      const pagination = toPagination(request.query as { page?: number; limit?: number });

      const result = await options.getReportsUseCase.execute({
        requesterId: request.user.id,
        status: status ?? 'open',
        pagination,
        categoryId,
      });

      return reply.send({
        data: {
          items: result.items,
          pagination: {
            total: result.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {},
      });
    },
  );

  fastify.get(
    '/reports/:id',
    {
      onRequest: [fastify.authenticate],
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
      const details = await options.getReportDetailsUseCase.execute({
        requesterId: request.user.id,
        reportId: id,
      });
      return reply.send({ data: details });
    },
  );

  fastify.post(
    '/reports/:id/resolve',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['note'],
          properties: {
            note: { type: 'string', minLength: 1, maxLength: 1000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { note } = request.body as { note: string };

      await options.resolveReportUseCase.execute({
        requesterId: request.user.id,
        reportId: id,
        note,
      });

      return reply.send({ data: { resolved: true } });
    },
  );

  fastify.post(
    '/reports/:id/dismiss',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['note'],
          properties: {
            note: { type: 'string', minLength: 1, maxLength: 1000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { note } = request.body as { note: string };

      await options.dismissReportUseCase.execute({
        requesterId: request.user.id,
        reportId: id,
        note,
      });

      return reply.send({ data: { dismissed: true } });
    },
  );

  fastify.post(
    '/reports/:id/notes',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['note'],
          properties: {
            note: { type: 'string', minLength: 1, maxLength: 2000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { note } = request.body as { note: string };

      const created = await options.addReportNoteUseCase.execute({
        requesterId: request.user.id,
        reportId: id,
        note,
      });

      return reply.code(201).send({ data: created });
    },
  );

  fastify.post(
    '/users/:id/ban',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['reason'],
          properties: {
            reason: { type: 'string', minLength: 10, maxLength: 500 },
            expiresAt: {
              anyOf: [{ type: 'string', format: 'date-time' }, { type: 'null' }],
            },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { reason, expiresAt } = request.body as { reason: string; expiresAt?: string | null };

      const ban = await options.banUserUseCase.execute({
        requesterId: request.user.id,
        userId: id,
        reason,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      });

      return reply.code(201).send({ data: ban });
    },
  );

  fastify.post(
    '/users/:id/unban',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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

      const result = await options.unbanUserUseCase.execute({
        requesterId: request.user.id,
        userId: id,
      });

      return reply.send({ data: result });
    },
  );

  fastify.get(
    '/users/:id/bans',
    {
      onRequest: [fastify.authenticate],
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

      const bans = await options.getUserBansUseCase.execute(request.user.id, id);
      return reply.send({ data: bans });
    },
  );

  fastify.patch(
    '/posts/:id/restore',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.restorePostUseCase.execute({
        requesterId: request.user.id,
        postId: id,
      });

      return reply.send({ data: { restored: true } });
    },
  );

  fastify.patch(
    '/threads/:id/lock',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.lockThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });
      return reply.send({ data: { locked: true } });
    },
  );

  fastify.patch(
    '/threads/:id/unlock',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.unlockThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });
      return reply.send({ data: { locked: false } });
    },
  );

  fastify.patch(
    '/threads/:id/restore',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.restoreThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });

      return reply.send({ data: { restored: true } });
    },
  );

  fastify.patch(
    '/threads/:id/pin',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.pinThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });
      return reply.send({ data: { pinned: true } });
    },
  );

  fastify.patch(
    '/threads/:id/unpin',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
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
      await options.unpinThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });
      return reply.send({ data: { pinned: false } });
    },
  );

  fastify.post(
    '/roles/assign',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['userId', 'role'],
          properties: {
            userId: { type: 'string', format: 'uuid' },
            role: { type: 'string', enum: ['admin', 'moderator'] },
            categoryId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { userId, role, categoryId } = request.body as {
        userId: string;
        role: 'admin' | 'moderator';
        categoryId?: string;
      };

      const assigned = await options.assignRoleUseCase.execute({
        requesterId: request.user.id,
        userId,
        role,
        categoryId: categoryId ?? null,
      });

      return reply.code(201).send({ data: assigned });
    },
  );

  fastify.delete(
    '/roles/revoke',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['userId', 'role'],
          properties: {
            userId: { type: 'string', format: 'uuid' },
            role: { type: 'string', enum: ['admin', 'moderator'] },
            categoryId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { userId, role, categoryId } = request.body as {
        userId: string;
        role: 'admin' | 'moderator';
        categoryId?: string;
      };

      await options.revokeRoleUseCase.execute({
        requesterId: request.user.id,
        userId,
        role,
        categoryId: categoryId ?? null,
      });

      return reply.send({ data: { revoked: true } });
    },
  );
};
