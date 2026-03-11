import cookie from '@fastify/cookie';
import csrf from '@fastify/csrf-protection';
import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import { env, getCsrfHmacKey } from '../config/env';

const plugin: FastifyPluginAsync = async (fastify) => {
  const hmacKey = getCsrfHmacKey();

  await fastify.register(cookie, { secret: env.cookieSecret });
  await fastify.register(csrf, {
    sessionPlugin: '@fastify/cookie',
    csrfOpts: {
      hmacKey,
    },
    cookieOpts: {
      httpOnly: true,
      signed: true,
      sameSite: 'strict',
      secure: env.isProduction,
      path: '/',
    },
    getUserInfo: (req) => {
      return req.user?.id ?? 'anonymous';
    },
  });
};

export const csrfPlugin = fp(plugin, {
  name: 'csrf-plugin',
});
