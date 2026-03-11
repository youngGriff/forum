import { FastifyInstance } from 'fastify';
import { apiRoutes } from '../application/routes';
import { UseCases } from './createUseCases';

export const registerRoutes = async (app: FastifyInstance, useCases: UseCases) => {
  await app.register(apiRoutes, {
    prefix: '/api/v1',
    ...useCases,
  });
};

