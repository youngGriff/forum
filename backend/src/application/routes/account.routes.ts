import { FastifyPluginAsync } from 'fastify';
import { ValidationError } from '../../domain/errors';
import { ApplicationError } from '../../domain/ApplicationError';
import { GetAccountProfileUseCase } from '../../domain/use-cases/account';
import { GetAccountSavedPostsUseCase } from '../../domain/use-cases/account';
import { GetAccountSubscriptionsUseCase } from '../../domain/use-cases/account';
import { UpdateAccountProfileUseCase } from '../../domain/use-cases/account';
import { ChangePasswordUseCase } from '../../domain/use-cases/account';
import { UploadAvatarUseCase } from '../../domain/use-cases/account';
import {
  createAuthRateLimit,
  createUploadRateLimit,
  createWriteRateLimit,
} from '../../infrastructure/rateLimit';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export type AccountRoutesOptions = {
  getAccountProfileUseCase: GetAccountProfileUseCase;
  getAccountSavedPostsUseCase: GetAccountSavedPostsUseCase;
  getAccountSubscriptionsUseCase: GetAccountSubscriptionsUseCase;
  updateAccountProfileUseCase: UpdateAccountProfileUseCase;
  changePasswordUseCase: ChangePasswordUseCase;
  uploadAvatarUseCase: UploadAvatarUseCase;
};

export const accountRoutes: FastifyPluginAsync<AccountRoutesOptions> = async (fastify, options) => {
  const writeRateLimit = createWriteRateLimit(fastify);
  const authRateLimit = createAuthRateLimit(fastify);
  const uploadRateLimit = createUploadRateLimit(fastify);

  fastify.get('/account', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    return reply.send({
      data: await options.getAccountProfileUseCase.execute(request.user.id),
    });
  });

  fastify.get(
    '/account/saved-posts',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { limit } = request.query as { limit?: number };

      return reply.send({
        data: await options.getAccountSavedPostsUseCase.execute(
          request.user.id,
          Math.min(100, Math.max(1, Number(limit ?? 20))),
        ),
      });
    },
  );

  fastify.patch(
    '/account',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        body: {
          type: 'object',
          minProperties: 1,
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 50 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { username } = request.body as {
        username?: string;
      };

      await options.updateAccountProfileUseCase.execute({
        userId: request.user.id,
        username,
      });

      return reply.send({
        data: await options.getAccountProfileUseCase.execute(request.user.id),
      });
    },
  );

  fastify.get(
    '/account/subscriptions',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            limit: { type: 'integer', minimum: 1, maximum: 50 },
          },
        },
      },
    },
    async (request, reply) => {
      const { limit } = request.query as { limit?: number };

      return reply.send({
        data: await options.getAccountSubscriptionsUseCase.execute(
          request.user.id,
          Math.min(50, Math.max(1, Number(limit ?? 20))),
        ),
      });
    },
  );

  fastify.post(
    '/account/password',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string', minLength: 8, maxLength: 100 },
            newPassword: { type: 'string', minLength: 8, maxLength: 100 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { currentPassword, newPassword } = request.body as {
        currentPassword: string;
        newPassword: string;
      };

      await options.changePasswordUseCase.execute({
        userId: request.user.id,
        currentPassword,
        newPassword,
      });

      return reply.send({ data: { changed: true } });
    },
  );

  fastify.post(
    '/account/avatar',
    {
      config: {
        multipartOptions: {
          limits: {
            fileSize: 5 * 1024 * 1024, // 5MB
            files: 1,
          },
        },
      },
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [uploadRateLimit],
    },
    async (request, reply) => {
      const avatar = await request.file();

      if (!avatar) {
        throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Avatar file is required');
      }

      if (!ALLOWED_MIME_TYPES.includes(avatar.mimetype)) {
        throw new ValidationError(
          ApplicationError.VALIDATION_ERROR,
          `Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`,
        );
      }

      const buffer = await avatar.toBuffer();

      const result = await options.uploadAvatarUseCase.execute({
        userId: request.user.id,
        file: {
          buffer,
          mimeType: avatar.mimetype,
          originalName: avatar.filename,
        },
      });

      return reply.send({ data: result });
    },
  );
};
