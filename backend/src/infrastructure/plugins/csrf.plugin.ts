import cookie from '@fastify/cookie';
import csrf from '@fastify/csrf-protection';
import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';

const plugin: FastifyPluginAsync = async (fastify) => {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) {
    throw new Error('COOKIE_SECRET is required');
  }
  const hmacKey = process.env.CSRF_HMAC_KEY ?? secret;

  await fastify.register(cookie, { secret });
  await fastify.register(csrf, {
    sessionPlugin: '@fastify/cookie',
    csrfOpts: {
      hmacKey,
    },
    cookieOpts: {
      httpOnly: true,
      signed: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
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
