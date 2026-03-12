import { FastifyInstance } from 'fastify';
import { corsPlugin } from '../infrastructure/plugins/cors.plugin';
import { csrfPlugin } from '../infrastructure/plugins/csrf.plugin';
import { authPlugin } from '../infrastructure/plugins/auth.plugin';
import { websocketPlugin } from '../infrastructure/plugins/websocket.plugin';

export const registerPlugins = async (app: FastifyInstance) => {
  await app.register(corsPlugin);
  await app.register(csrfPlugin);
  await app.register(authPlugin);
  await app.register(websocketPlugin);
};
