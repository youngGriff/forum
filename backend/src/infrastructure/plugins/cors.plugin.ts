import cors from '@fastify/cors';
import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import { getFrontendUrl } from '../config/getFrontendUrl';

const plugin: FastifyPluginAsync = async (fastify) => {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    await fastify.register(cors, {
      // In local development we reflect any Origin.
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    });
    return;
  }

  const frontendUrl = getFrontendUrl();

  await fastify.register(cors, {
    origin: (origin, callback) => {
      // Non-browser clients (curl/postman) often do not send Origin.
      if (!origin) {
        callback(null, true);
        return;
      }
      if (origin === frontendUrl) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  });
};

export const corsPlugin = fp(plugin, {
  name: 'cors-plugin',
});
