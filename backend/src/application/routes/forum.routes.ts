import { FastifyPluginAsync } from 'fastify';
import { CreateThreadUseCase } from '../../domain/use-cases/CreateThreadUseCase';
import { GetCategoriesUseCase } from '../../domain/use-cases/GetCategoriesUseCase';
import { GetCategoryThreadsUseCase } from '../../domain/use-cases/GetCategoryThreadsUseCase';
import { GetThreadUseCase } from '../../domain/use-cases/GetThreadUseCase';

type ForumRoutesOptions = {
  getCategoriesUseCase: GetCategoriesUseCase;
  getCategoryThreadsUseCase: GetCategoryThreadsUseCase;
  createThreadUseCase: CreateThreadUseCase;
  getThreadUseCase: GetThreadUseCase;
};

const toPagination = (query: { page?: number; limit?: number }) => {
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  return { page, limit };
};

export const forumRoutes: FastifyPluginAsync<ForumRoutesOptions> = async (fastify, options) => {
  fastify.get('/categories', async (_request, reply) => {
    const categories = await options.getCategoriesUseCase.execute();
    return reply.send({ data: categories });
  });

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
      const result = await options.getCategoryThreadsUseCase.execute(slug, pagination);

      return reply.send({
        data: result.threads,
        meta: {
          total: result.total,
          page: pagination.page,
          limit: pagination.limit,
          category: result.category,
        },
      });
    },
  );

  fastify.post(
    '/threads',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        body: {
          type: 'object',
          required: ['title', 'categoryId'],
          properties: {
            title: { type: 'string', minLength: 3, maxLength: 255 },
            categoryId: { type: 'string', format: 'uuid' },
          },
        },
      },
    },
    async (request, reply) => {
      const { title, categoryId } = request.body as { title: string; categoryId: string };
      const thread = await options.createThreadUseCase.execute({
        title,
        categoryId,
        authorId: request.user.id,
      });

      return reply.code(201).send({ data: thread });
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
      const result = await options.getThreadUseCase.execute(id, pagination);

      return reply.send({
        data: result.threadPage,
        meta: {
          total: result.total,
          page: pagination.page,
          limit: pagination.limit,
        },
      });
    },
  );
};
