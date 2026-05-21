import { FastifyInstance, FastifyRequest } from 'fastify';
import { TooManyRequestsError } from '../domain/errors';
import { env } from './config/env';

const userOrIpKeyGenerator = (request: FastifyRequest) => request.user?.id ?? request.ip;

const buildErrorResponse =
  (message: string) =>
  (_request: FastifyRequest, context: { max: number; after: string; ttl: number }) => {
    return new TooManyRequestsError(
      message,
      env.isProduction
        ? undefined
        : {
            retryAfterSeconds: Math.max(1, Math.ceil(context.ttl / 1000)),
            limit: context.max,
            retryAfterHuman: context.after,
          },
    );
  };

export const createAuthRateLimit = (fastify: FastifyInstance) =>
  fastify.rateLimit({
    groupId: 'auth',
    max: env.rateLimit.authMax,
    timeWindow: env.rateLimit.authWindowMs,
    errorResponseBuilder: buildErrorResponse(
      'Too many authentication attempts. Please try again later.',
    ),
  });

export const createWriteRateLimit = (fastify: FastifyInstance) =>
  fastify.rateLimit({
    groupId: 'write',
    max: env.rateLimit.writeMax,
    timeWindow: env.rateLimit.writeWindowMs,
    keyGenerator: userOrIpKeyGenerator,
    errorResponseBuilder: buildErrorResponse('You are doing that too quickly. Please slow down.'),
  });

export const createReportRateLimit = (fastify: FastifyInstance) =>
  fastify.rateLimit({
    groupId: 'report',
    max: env.rateLimit.reportMax,
    timeWindow: env.rateLimit.reportWindowMs,
    keyGenerator: userOrIpKeyGenerator,
    errorResponseBuilder: buildErrorResponse(
      'Too many reports in a short time. Please try again later.',
    ),
  });

export const createReactionRateLimit = (fastify: FastifyInstance) =>
  fastify.rateLimit({
    groupId: 'reaction',
    max: env.rateLimit.reactionMax,
    timeWindow: env.rateLimit.reactionWindowMs,
    keyGenerator: userOrIpKeyGenerator,
    errorResponseBuilder: buildErrorResponse(
      'Too many reactions in a short time. Please slow down.',
    ),
  });

export const createUploadRateLimit = (fastify: FastifyInstance) =>
  fastify.rateLimit({
    groupId: 'upload',
    max: env.rateLimit.uploadMax,
    timeWindow: env.rateLimit.uploadWindowMs,
    keyGenerator: userOrIpKeyGenerator,
    errorResponseBuilder: buildErrorResponse(
      'Too many uploads in a short time. Please try again later.',
    ),
  });
