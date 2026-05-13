import { FastifyPluginAsync } from 'fastify';
import { ApplicationError } from '../../domain/ApplicationError';
import { ValidationError } from '../../domain/errors';
import { CreateThreadUseCase } from '../../domain/use-cases/threads';
import { CreateCategoryUseCase } from '../../domain/use-cases/categories';
import { GetForumHomeUseCase } from '../../domain/use-cases/home';
import { CreatePostUseCase } from '../../domain/use-cases/posts';
import { UpdatePostUseCase } from '../../domain/use-cases/posts';
import { ReactToPostUseCase } from '../../domain/use-cases/reactions';
import { RemoveReactionUseCase } from '../../domain/use-cases/reactions';
import { DeletePostUseCase } from '../../domain/use-cases/posts';
import { DeleteThreadUseCase } from '../../domain/use-cases/threads';
import { GetCategoriesUseCase } from '../../domain/use-cases/categories';
import { GetCategoryThreadsUseCase } from '../../domain/use-cases/categories';
import { GetThreadUseCase } from '../../domain/use-cases/threads';
import { ReportPostUseCase } from '../../domain/use-cases/reports';
import { UpdateCategoryUseCase } from '../../domain/use-cases/categories';
import { SubscribeToThreadUseCase } from '../../domain/use-cases/threads';
import { UnsubscribeFromThreadUseCase } from '../../domain/use-cases/threads';
import { SearchThreadsUseCase } from '../../domain/use-cases/threads';
import { SearchPostsUseCase } from '../../domain/use-cases/posts';
import { SavePostUseCase } from '../../domain/use-cases/posts';
import { UnsavePostUseCase } from '../../domain/use-cases/posts';
import { UploadPostImageUseCase } from '../../domain/use-cases/posts';
import { GetPublicUserProfileUseCase } from '../../domain/use-cases/users';
import { GetPublicUserActivityUseCase } from '../../domain/use-cases/users';
import { SearchMentionableUsersUseCase } from '../../domain/use-cases/users';
import { ReactionType } from '../../domain/entities/Reaction';
import {
  createReactionRateLimit,
  createReportRateLimit,
  createUploadRateLimit,
  createWriteRateLimit,
} from '../../infrastructure/rateLimit';

export type ForumRoutesOptions = {
  getForumHomeUseCase: GetForumHomeUseCase;
  getCategoriesUseCase: GetCategoriesUseCase;
  getCategoryThreadsUseCase: GetCategoryThreadsUseCase;
  searchThreadsUseCase: SearchThreadsUseCase;
  searchPostsUseCase: SearchPostsUseCase;
  getPublicUserProfileUseCase: GetPublicUserProfileUseCase;
  getPublicUserActivityUseCase: GetPublicUserActivityUseCase;
  searchMentionableUsersUseCase: SearchMentionableUsersUseCase;
  createThreadUseCase: CreateThreadUseCase;
  getThreadUseCase: GetThreadUseCase;
  createCategoryUseCase: CreateCategoryUseCase;
  updateCategoryUseCase: UpdateCategoryUseCase;
  createPostUseCase: CreatePostUseCase;
  updatePostUseCase: UpdatePostUseCase;
  reactToPostUseCase: ReactToPostUseCase;
  removeReactionUseCase: RemoveReactionUseCase;
  deletePostUseCase: DeletePostUseCase;
  deleteThreadUseCase: DeleteThreadUseCase;
  reportPostUseCase: ReportPostUseCase;
  subscribeToThreadUseCase: SubscribeToThreadUseCase;
  unsubscribeFromThreadUseCase: UnsubscribeFromThreadUseCase;
  savePostUseCase: SavePostUseCase;
  unsavePostUseCase: UnsavePostUseCase;
  uploadPostImageUseCase: UploadPostImageUseCase;
};

const toPagination = (query: { page?: number; limit?: number }) => {
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  return { page, limit };
};

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const forumRoutes: FastifyPluginAsync<ForumRoutesOptions> = async (fastify, options) => {
  const writeRateLimit = createWriteRateLimit(fastify);
  const reportRateLimit = createReportRateLimit(fastify);
  const reactionRateLimit = createReactionRateLimit(fastify);
  const uploadRateLimit = createUploadRateLimit(fastify);

  fastify.get('/home', async (_request, reply) => {
    const home = await options.getForumHomeUseCase.execute();
    return reply.send({ data: home });
  });

  fastify.get('/categories', async (_request, reply) => {
    const categories = await options.getCategoriesUseCase.execute();
    return reply.send({ data: categories });
  });

  fastify.get(
    '/users/suggest',
    {
      schema: {
        querystring: {
          type: 'object',
          required: ['query'],
          properties: {
            query: { type: 'string', minLength: 2, maxLength: 50 },
            limit: { type: 'integer', minimum: 1, maximum: 10 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { query, limit } = request.query as { query: string; limit?: number };
      const users = await options.searchMentionableUsersUseCase.execute(
        query,
        Math.min(10, Math.max(1, Number(limit ?? 5))),
      );

      return reply.send({ data: users });
    },
  );

  fastify.get(
    '/users/:username/activity',
    {
      schema: {
        params: {
          type: 'object',
          required: ['username'],
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 50 },
          },
          additionalProperties: false,
        },
        querystring: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['threads', 'posts'] },
            categoryId: { type: 'string', format: 'uuid' },
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 50 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { username } = request.params as { username: string };
      const { type, categoryId } = request.query as {
        type?: 'threads' | 'posts';
        categoryId?: string;
        page?: number;
        limit?: number;
      };
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      const activity = await options.getPublicUserActivityUseCase.execute({
        username,
        type: type ?? 'threads',
        categoryId,
        pagination,
      });

      return reply.send({
        data: {
          user: activity.user,
          type: activity.type,
          categories: activity.categories,
          items: activity.items.items,
          pagination: {
            total: activity.items.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {
          type: activity.type,
          categoryId: categoryId ?? null,
        },
      });
    },
  );

  fastify.get(
    '/users/:username',
    {
      schema: {
        params: {
          type: 'object',
          required: ['username'],
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 50 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { username } = request.params as { username: string };
      const profile = await options.getPublicUserProfileUseCase.execute(username);

      return reply.send({ data: profile });
    },
  );

  fastify.get(
    '/search/threads',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            query: { type: 'string', minLength: 3, maxLength: 25 },
            authorUsername: { type: 'string', minLength: 3, maxLength: 50 },
            categoryId: { type: 'string', format: 'uuid' },
            dateFrom: { type: 'string', format: 'date' },
            dateTo: { type: 'string', format: 'date' },
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
          anyOf: [
            { required: ['query'] },
            { required: ['authorUsername'] },
            { required: ['dateFrom'] },
            { required: ['dateTo'] },
            { required: ['categoryId'] },
          ],
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { query, authorUsername, categoryId, dateFrom, dateTo } = request.query as {
        query?: string;
        authorUsername?: string;
        categoryId?: string;
        dateFrom?: string;
        dateTo?: string;
        page?: number;
        limit?: number;
      };
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      const result = await options.searchThreadsUseCase.execute({
        query,
        authorUsername,
        categoryId,
        dateFrom,
        dateTo,
        pagination,
      });

      return reply.send({
        data: {
          items: result.threads.items,
          pagination: {
            total: result.threads.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {
          query: query?.trim() ?? '',
          category: result.category,
          author: result.author,
          authorUsername: authorUsername?.trim() ?? null,
          dateFrom: dateFrom ?? null,
          dateTo: dateTo ?? null,
        },
      });
    },
  );

  fastify.get(
    '/search/posts',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            query: { type: 'string', minLength: 3, maxLength: 25 },
            authorUsername: { type: 'string', minLength: 3, maxLength: 50 },
            categoryId: { type: 'string', format: 'uuid' },
            dateFrom: { type: 'string', format: 'date' },
            dateTo: { type: 'string', format: 'date' },
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
          anyOf: [
            { required: ['query'] },
            { required: ['authorUsername'] },
            { required: ['dateFrom'] },
            { required: ['dateTo'] },
            { required: ['categoryId'] },
          ],
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { query, authorUsername, categoryId, dateFrom, dateTo } = request.query as {
        query?: string;
        authorUsername?: string;
        categoryId?: string;
        dateFrom?: string;
        dateTo?: string;
        page?: number;
        limit?: number;
      };
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      const result = await options.searchPostsUseCase.execute({
        query,
        authorUsername,
        categoryId,
        dateFrom,
        dateTo,
        pagination,
      });

      return reply.send({
        data: {
          items: result.posts.items,
          pagination: {
            total: result.posts.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {
          query: query?.trim() ?? '',
          category: result.category,
          author: result.author,
          authorUsername: authorUsername?.trim() ?? null,
          dateFrom: dateFrom ?? null,
          dateTo: dateTo ?? null,
        },
      });
    },
  );

  fastify.post(
    '/uploads/images',
    {
      config: {
        multipartOptions: {
          limits: {
            fileSize: 8 * 1024 * 1024,
            files: 1,
          },
        },
      },
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [uploadRateLimit],
    },
    async (request, reply) => {
      const image = await request.file();

      if (!image) {
        throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Image file is required');
      }

      if (!ALLOWED_IMAGE_MIME_TYPES.includes(image.mimetype)) {
        throw new ValidationError(
          ApplicationError.VALIDATION_ERROR,
          `Invalid file type. Allowed types: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}`,
        );
      }

      const buffer = await image.toBuffer();
      const upload = await options.uploadPostImageUseCase.execute({
        userId: request.user.id,
        file: {
          buffer,
          mimeType: image.mimetype,
          originalName: image.filename,
        },
      });

      return reply.code(201).send({ data: upload });
    },
  );

  fastify.post(
    '/categories',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['name', 'slug', 'description', 'displayOrder'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 100 },
            slug: {
              type: 'string',
              minLength: 1,
              maxLength: 100,
              pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
            },
            description: { type: 'string', minLength: 1, maxLength: 1000 },
            displayOrder: { type: 'integer', minimum: 0, maximum: 100000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { name, slug, description, displayOrder } = request.body as {
        name: string;
        slug: string;
        description: string;
        displayOrder: number;
      };

      const category = await options.createCategoryUseCase.execute({
        requesterId: request.user.id,
        name,
        slug,
        description,
        displayOrder,
      });

      return reply.code(201).send({ data: category });
    },
  );

  fastify.patch(
    '/categories/:id',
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
          minProperties: 1,
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 100 },
            slug: {
              type: 'string',
              minLength: 1,
              maxLength: 100,
              pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
            },
            description: { type: 'string', minLength: 1, maxLength: 1000 },
            displayOrder: { type: 'integer', minimum: 0, maximum: 100000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = request.body as {
        name?: string;
        slug?: string;
        description?: string;
        displayOrder?: number;
      };

      const category = await options.updateCategoryUseCase.execute({
        requesterId: request.user.id,
        id,
        ...body,
      });

      return reply.send({ data: category });
    },
  );

  fastify.get(
    '/categories/:slug/threads',
    {
      schema: {
        params: {
          type: 'object',
          required: ['slug'],
          properties: {
            slug: { type: 'string', minLength: 1 },
          },
        },
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params as { slug: string };
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      let requesterId: string | null = null;
      if (request.cookies.accessToken) {
        try {
          await request.jwtVerify();
          requesterId = request.user?.id ?? null;
        } catch {
          requesterId = null;
        }
      }
      const result = await options.getCategoryThreadsUseCase.execute(slug, pagination, requesterId);

      return reply.send({
        data: {
          category: result.category,
          items: result.threads.items,
          pagination: {
            total: result.threads.pagination.totalLength,
            page: pagination.page,
            limit: pagination.limit,
          },
        },
        meta: {},
      });
    },
  );

  fastify.post(
    '/threads',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [writeRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['title', 'content', 'categoryId'],
          properties: {
            title: { type: 'string', minLength: 3, maxLength: 255 },
            content: { type: 'string', minLength: 1, maxLength: 10000 },
            categoryId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { title, content, categoryId } = request.body as {
        title: string;
        content: string;
        categoryId: string;
      };
      const thread = await options.createThreadUseCase.execute({
        title,
        content,
        categoryId,
        authorId: request.user.id,
      });

      return reply.code(201).send({ data: thread });
    },
  );

  fastify.post(
    '/threads/:id/posts',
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
          required: ['content'],
          properties: {
            content: { type: 'string', minLength: 1, maxLength: 10000 },
            quoteIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
              maxItems: 5,
            },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { content, quoteIds } = request.body as { content: string; quoteIds?: string[] };

      const post = await options.createPostUseCase.execute({
        threadId: id,
        authorId: request.user.id,
        content,
        quoteIds,
      });

      return reply.code(201).send({ data: post });
    },
  );

  fastify.post(
    '/posts/:id/report',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [reportRateLimit],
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
            reason: { type: 'string', minLength: 10, maxLength: 1000 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason: string };

      const report = await options.reportPostUseCase.execute({
        requesterId: request.user.id,
        postId: id,
        reason,
      });

      return reply.code(201).send({ data: report });
    },
  );

  fastify.get(
    '/threads/:id',
    {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const pagination = toPagination(request.query as { page?: number; limit?: number });
      let requesterId: string | null = null;
      if (request.cookies.accessToken) {
        try {
          await request.jwtVerify();
          requesterId = request.user?.id ?? null;
        } catch {
          requesterId = null;
        }
      }

      const result = await options.getThreadUseCase.execute(id, pagination, requesterId);

      return reply.send({
        data: {
          ...result,
        },
        meta: {},
      });
    },
  );

  fastify.post(
    '/threads/:id/subscribe',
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
      const result = await options.subscribeToThreadUseCase.execute(request.user.id, id);

      return reply.send({ data: result });
    },
  );

  fastify.delete(
    '/threads/:id/subscribe',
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
      const result = await options.unsubscribeFromThreadUseCase.execute(request.user.id, id);

      return reply.send({ data: result });
    },
  );

  fastify.post(
    '/posts/:id/save',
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
      const result = await options.savePostUseCase.execute(request.user.id, id);

      return reply.send({ data: result });
    },
  );

  fastify.delete(
    '/posts/:id/save',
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
      const result = await options.unsavePostUseCase.execute(request.user.id, id);

      return reply.send({ data: result });
    },
  );

  fastify.post(
    '/posts/:id/reactions',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [reactionRateLimit],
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
          required: ['type'],
          properties: {
            type: { type: 'string', enum: ['like', 'heart', 'fire', 'thinking', 'laugh'] },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { type } = request.body as { type: ReactionType };

      const summary = await options.reactToPostUseCase.execute({
        requesterId: request.user.id,
        postId: id,
        type,
      });

      return reply.send({ data: summary });
    },
  );

  fastify.delete(
    '/posts/:id/reactions',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      preHandler: [reactionRateLimit],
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

      const summary = await options.removeReactionUseCase.execute({
        requesterId: request.user.id,
        postId: id,
      });

      return reply.send({ data: summary });
    },
  );

  fastify.patch(
    '/posts/:id',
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
          required: ['content'],
          properties: {
            content: { type: 'string', minLength: 1, maxLength: 10000 },
            quoteIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
              maxItems: 5,
            },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { content, quoteIds } = request.body as { content: string; quoteIds?: string[] };

      const post = await options.updatePostUseCase.execute({
        requesterId: request.user.id,
        postId: id,
        content,
        quoteIds,
      });

      return reply.send({ data: post });
    },
  );

  fastify.delete(
    '/posts/:id',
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
        querystring: {
          type: 'object',
          properties: {
            reason: { type: 'string', minLength: 1, maxLength: 500 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { reason } = request.query as { reason?: string };

      await options.deletePostUseCase.execute({
        requesterId: request.user.id,
        postId: id,
        reason: reason ?? null,
      });

      return reply.send({ data: { deleted: true } });
    },
  );

  fastify.delete(
    '/threads/:id',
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

      await options.deleteThreadUseCase.execute({
        requesterId: request.user.id,
        threadId: id,
      });

      return reply.send({ data: { deleted: true } });
    },
  );
};
