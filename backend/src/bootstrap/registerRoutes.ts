import { FastifyInstance } from 'fastify';
import { apiRoutes } from '../application/routes';
import { UseCases } from './createUseCases';
import { Infrastructure } from './createInfrastructure';

export const registerRoutes = async (
  app: FastifyInstance,
  useCases: UseCases,
  infra: Infrastructure,
) => {
  await app.register(apiRoutes, {
    prefix: '/api/v1',
    ...useCases,
  });
};
