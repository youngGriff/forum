import { FastifyInstance } from 'fastify';
import { apiRoutes } from '../application/routes';
import { UseCases } from './createUseCases';
import { wsRoutes } from '../application/routes/ws.routes';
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

  await app.register(wsRoutes, {
    connectionManager: infra.services.connectionManager,
    notificationRepository: infra.repositories.notificationRepository,
  });
};
