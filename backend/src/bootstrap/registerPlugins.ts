import { FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { corsPlugin } from '../infrastructure/plugins/cors.plugin';
import { csrfPlugin } from '../infrastructure/plugins/csrf.plugin';
import { authPlugin } from '../infrastructure/plugins/auth.plugin';
import { socketIoPlugin } from '../infrastructure/plugins/socketio.plugin';
import { multipartPlugin } from '../infrastructure/plugins/multipart.plugin';
import { Infrastructure } from './createInfrastructure';

export const registerPlugins = async (app: FastifyInstance, infra: Infrastructure) => {
  await app.register(corsPlugin);
  await app.register(csrfPlugin);
  await app.register(authPlugin);
  await app.register(rateLimit, { global: false, hook: 'preHandler' });
  await app.register(socketIoPlugin, {
    notificationRepository: infra.repositories.notificationRepository,
    threadRepository: infra.repositories.threadRepository,
    realtimeService: infra.services.realtimeService,
  });
  await app.register(multipartPlugin);
};
