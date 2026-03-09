import jwt from '@fastify/jwt';
import fp from 'fastify-plugin';
import { FastifyPluginAsync } from 'fastify';
import { UnauthorizedError } from '../../domain/errors';
import {ApplicationError} from "../../domain/ApplicationError.ts";

const plugin: FastifyPluginAsync = async (fastify) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET is required');
  }

  await fastify.register(jwt, { secret });

  fastify.decorate('authenticate', async (request) => {
    const token = request.cookies.accessToken;
    if (!token) {
      throw new UnauthorizedError(ApplicationError.UNAUTHORIZED, 'Access token missing');
    }
    try {
      await request.jwtVerify({ token });
    } catch {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid access token');
    }
  });
};

export const authPlugin = fp(plugin, {
  name: 'auth-plugin',
});
