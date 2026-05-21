import { FastifyInstance } from 'fastify';
import { ApplicationError } from '../../domain/ApplicationError';
import { AppError } from '../../domain/errors';
import { formatValidationErrors } from './validationFormatter';
import { env } from '../../infrastructure/config/env';

const HTTP_STATUS: Record<ApplicationError, number> = {
  [ApplicationError.BAD_REQUEST]: 400,
  [ApplicationError.VALIDATION_ERROR]: 422,
  [ApplicationError.UNAUTHORIZED]: 401,
  [ApplicationError.INVALID_TOKEN]: 401,
  [ApplicationError.FORBIDDEN]: 403,
  [ApplicationError.USER_BANNED]: 403,
  [ApplicationError.CSRF_MISMATCH]: 403,
  [ApplicationError.EMAIL_NOT_VERIFIED]: 403,
  [ApplicationError.NOT_FOUND]: 404,
  [ApplicationError.CONFLICT]: 409,
  [ApplicationError.EMAIL_TAKEN]: 409,
  [ApplicationError.USERNAME_TAKEN]: 409,
  [ApplicationError.TOO_MANY_REQUESTS]: 429,
  [ApplicationError.THREAD_LOCKED]: 422,
  [ApplicationError.QUOTED_POST_NOT_IN_THREAD]: 422,
  [ApplicationError.INTERNAL_ERROR]: 500,
};

const STATUS_TO_APP_ERROR: Record<number, ApplicationError> = {
  400: ApplicationError.BAD_REQUEST,
  401: ApplicationError.UNAUTHORIZED,
  403: ApplicationError.FORBIDDEN,
  404: ApplicationError.NOT_FOUND,
  409: ApplicationError.CONFLICT,
  429: ApplicationError.TOO_MANY_REQUESTS,
  422: ApplicationError.VALIDATION_ERROR,
  500: ApplicationError.INTERNAL_ERROR,
};

export const registerGlobalErrorHandlers = (app: FastifyInstance) => {
  app.setErrorHandler((error, request, reply) => {
    if (AppError.isAppError(error)) {
      const status = HTTP_STATUS[error.code] ?? 500;
      return reply.code(status).send({
        error: error.message,
        code: error.code,
        ...(error.meta && { meta: error.meta }),
      });
    }

    if ((error as { validation?: unknown }).validation) {
      const validation = (error as { validation: unknown }).validation;
      return reply.code(400).send({
        error: 'Invalid request',
        code: ApplicationError.BAD_REQUEST,
        meta: { validation: formatValidationErrors(validation) },
      });
    }

    const unknownError = error instanceof Error ? error : new Error('Unknown error');
    const statusCode = (error as { statusCode?: number }).statusCode;

    if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600) {
      const fallbackCode = STATUS_TO_APP_ERROR[statusCode] ?? ApplicationError.INTERNAL_ERROR;
      const errorCode = (error as { code?: unknown }).code;
      return reply.code(statusCode).send({
        error: unknownError.message || 'Request failed',
        code: typeof errorCode === 'string' ? errorCode : fallbackCode,
      });
    }

    request.log.error(
      { error: unknownError.toString(), stack: unknownError.stack },
      'Unhandled error',
    );
    return reply.code(500).send({
      error: 'Internal server error',
      code: ApplicationError.INTERNAL_ERROR,
      stack: env.isProduction ? undefined : unknownError.stack,
    });
  });

  app.setNotFoundHandler((_request, reply) => {
    return reply.code(404).send({ error: 'Route not found', code: ApplicationError.NOT_FOUND });
  });
};
