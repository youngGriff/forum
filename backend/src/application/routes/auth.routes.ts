import { FastifyPluginAsync, FastifyReply } from 'fastify';
import { LoginUserUseCase } from '../../domain/use-cases/auth';
import { RegisterUserUseCase } from '../../domain/use-cases/auth';
import { RefreshSessionUseCase } from '../../domain/use-cases/auth';
import { LogoutUserUseCase } from '../../domain/use-cases/auth';
import { UnauthorizedError } from '../../domain/errors';
import { VerifyEmailUseCase } from '../../domain/use-cases/auth';
import { ResendVerificationEmailUseCase } from '../../domain/use-cases/auth';
import { RequestPasswordResetUseCase } from '../../domain/use-cases/auth';
import { ResetPasswordUseCase } from '../../domain/use-cases/auth';
import { ApplicationError } from '../../domain/ApplicationError';
import { GetCurrentUserUseCase } from '../../domain/use-cases/auth';

import { env } from '../../infrastructure/config/env';
import { createAuthRateLimit } from '../../infrastructure/rateLimit';

export type AuthRoutesOptions = {
  registerUserUseCase: RegisterUserUseCase;
  loginUserUseCase: LoginUserUseCase;
  refreshSessionUseCase: RefreshSessionUseCase;
  logoutUserUseCase: LogoutUserUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  resendVerificationEmailUseCase: ResendVerificationEmailUseCase;
  requestPasswordResetUseCase: RequestPasswordResetUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  getCurrentUserUseCase: GetCurrentUserUseCase;
};

const cookieBase = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict' as const,
};

const csrfCookieBase = {
  httpOnly: false,
  secure: env.isProduction,
  sameSite: 'strict' as const,
  path: '/',
};

const refreshTokenMaxAgeSeconds = env.refreshTokenTtlDays * 24 * 60 * 60;
const accessTokenExpiresIn = `${env.accessTokenTtlMinutes}m`;

const setAuthCookies = (reply: FastifyReply, accessToken: string, refreshToken: string) => {
  reply.setCookie('accessToken', accessToken, {
    ...cookieBase,
    path: '/',
  });
  reply.setCookie('refreshToken', refreshToken, {
    ...cookieBase,
    path: '/api/v1/auth/refresh',
    maxAge: refreshTokenMaxAgeSeconds,
  });
};

const clearAuthCookies = (reply: FastifyReply) => {
  reply.clearCookie('accessToken', { ...cookieBase, path: '/' });
  reply.clearCookie('refreshToken', { ...cookieBase, path: '/api/v1/auth/refresh' });
  reply.clearCookie('csrfToken', csrfCookieBase);
};

const setCsrfCookie = (reply: FastifyReply, userId: string) => {
  const csrfToken = reply.generateCsrf({ userInfo: userId });
  reply.setCookie('csrfToken', csrfToken, csrfCookieBase);
};

const buildAuthResponse = async (userId: string, getCurrentUserUseCase: GetCurrentUserUseCase) => {
  const currentUser = await getCurrentUserUseCase.execute(userId);

  return {
    user: currentUser.user,
    activeBan: currentUser.activeBan,
    permissions: currentUser.permissions,
  };
};

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (fastify, options) => {
  const authRateLimit = createAuthRateLimit(fastify);

  fastify.post(
    '/auth/register',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['email', 'username', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            username: { type: 'string', minLength: 3, maxLength: 50 },
            password: { type: 'string', minLength: 8, maxLength: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { email, username, password } = request.body as {
        email: string;
        username: string;
        password: string;
      };

      const result = await options.registerUserUseCase.execute({
        email,
        username,
        password,
      });

      return reply.send({ data: result });
    },
  );

  fastify.post(
    '/auth/login',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8, maxLength: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body as {
        email: string;
        password: string;
      };

      const result = await options.loginUserUseCase.execute({ email, password });

      const accessToken = fastify.jwt.sign(
        { id: result.user.id },
        { expiresIn: accessTokenExpiresIn },
      );
      setAuthCookies(reply, accessToken, result.refreshToken);
      setCsrfCookie(reply, result.user.id);

      return reply.send({
        data: await buildAuthResponse(result.user.id, options.getCurrentUserUseCase),
      });
    },
  );

  fastify.get('/me', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    setCsrfCookie(reply, request.user.id);

    return reply.send({
      data: await buildAuthResponse(request.user.id, options.getCurrentUserUseCase),
    });
  });

  fastify.post('/auth/refresh', { preHandler: [authRateLimit] }, async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }

    const result = await options.refreshSessionUseCase.execute({ refreshToken });
    const accessToken = fastify.jwt.sign(
      { id: result.user.id },
      { expiresIn: accessTokenExpiresIn },
    );
    setAuthCookies(reply, accessToken, result.refreshToken);
    setCsrfCookie(reply, result.user.id);

    return reply.send({
      data: await buildAuthResponse(result.user.id, options.getCurrentUserUseCase),
    });
  });

  fastify.post(
    '/auth/verify-email',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['token'],
          properties: {
            token: { type: 'string', minLength: 10 },
          },
        },
      },
    },
    async (request, reply) => {
      const { token } = request.body as { token: string };
      await options.verifyEmailUseCase.execute({ token });
      return reply.send({ data: { verified: true } });
    },
  );

  fastify.post(
    '/auth/resend-verification',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email' },
          },
        },
      },
    },
    async (request, reply) => {
      const { email } = request.body as { email: string };
      await options.resendVerificationEmailUseCase.execute({ email });
      return reply.send({
        data: {
          sent: true,
          message: 'If the account exists, a verification email was sent',
        },
      });
    },
  );

  fastify.post(
    '/auth/forgot-password',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email' },
          },
        },
      },
    },
    async (request, reply) => {
      const { email } = request.body as { email: string };
      await options.requestPasswordResetUseCase.execute({ email });
      return reply.send({
        data: {
          sent: true,
          message: 'If the account exists, a reset email was sent',
        },
      });
    },
  );

  fastify.post(
    '/auth/reset-password',
    {
      preHandler: [authRateLimit],
      schema: {
        body: {
          type: 'object',
          required: ['token', 'password'],
          properties: {
            token: { type: 'string', minLength: 10 },
            password: { type: 'string', minLength: 8, maxLength: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { token, password } = request.body as { token: string; password: string };
      await options.resetPasswordUseCase.execute({ token, password });
      return reply.send({ data: { reset: true } });
    },
  );

  fastify.delete(
    '/auth/logout',
    { onRequest: [fastify.authenticate, fastify.csrfProtection] },
    async (request, reply) => {
      const refreshToken = request.cookies.refreshToken;
      if (refreshToken) {
        await options.logoutUserUseCase.execute({ refreshToken });
      }
      clearAuthCookies(reply);
      return reply.send({ data: { success: true } });
    },
  );
};
