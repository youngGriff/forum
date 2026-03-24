import { FastifyPluginAsync, FastifyReply } from 'fastify';
import { LoginUserUseCase } from '../../domain/use-cases/LoginUserUseCase';
import { RegisterUserUseCase } from '../../domain/use-cases/RegisterUserUseCase';
import { RefreshSessionUseCase } from '../../domain/use-cases/RefreshSessionUseCase';
import { LogoutUserUseCase } from '../../domain/use-cases/LogoutUserUseCase';
import { UnauthorizedError } from '../../domain/errors';
import { VerifyEmailUseCase } from '../../domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../../domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../../domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../../domain/use-cases/ResetPasswordUseCase';
import { ApplicationError } from '../../domain/ApplicationError.ts';
import { GetCurrentUserUseCase } from '../../domain/use-cases/GetCurrentUserUseCase';
import { GetAccountProfileUseCase } from '../../domain/use-cases/GetAccountProfileUseCase';
import { GetAccountSubscriptionsUseCase } from '../../domain/use-cases/GetAccountSubscriptionsUseCase';
import { UpdateAccountProfileUseCase } from '../../domain/use-cases/UpdateAccountProfileUseCase';
import { ChangePasswordUseCase } from '../../domain/use-cases/ChangePasswordUseCase';
import { env } from '../../infrastructure/config/env';

type AuthRoutesOptions = {
  registerUserUseCase: RegisterUserUseCase;
  loginUserUseCase: LoginUserUseCase;
  refreshSessionUseCase: RefreshSessionUseCase;
  logoutUserUseCase: LogoutUserUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  resendVerificationEmailUseCase: ResendVerificationEmailUseCase;
  requestPasswordResetUseCase: RequestPasswordResetUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  getCurrentUserUseCase: GetCurrentUserUseCase;
  getAccountProfileUseCase: GetAccountProfileUseCase;
  getAccountSubscriptionsUseCase: GetAccountSubscriptionsUseCase;
  updateAccountProfileUseCase: UpdateAccountProfileUseCase;
  changePasswordUseCase: ChangePasswordUseCase;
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

const accessTokenMaxAgeSeconds = env.accessTokenTtlMinutes * 60;
const refreshTokenMaxAgeSeconds = env.refreshTokenTtlDays * 24 * 60 * 60;
const accessTokenExpiresIn = `${env.accessTokenTtlMinutes}m`;

const setAuthCookies = (reply: FastifyReply, accessToken: string, refreshToken: string) => {
  reply.setCookie('accessToken', accessToken, {
    ...cookieBase,
    path: '/',
    maxAge: accessTokenMaxAgeSeconds,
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

const buildAuthResponse = async (
  userId: string,
  getCurrentUserUseCase: GetCurrentUserUseCase,
) => {
  const currentUser = await getCurrentUserUseCase.execute(userId);

  return {
    user: currentUser.user,
    activeBan: currentUser.activeBan,
    permissions: currentUser.permissions,
  };
};

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (fastify, options) => {
  fastify.post(
    '/auth/register',
    {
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

      const accessToken = fastify.jwt.sign({ id: result.user.id }, { expiresIn: accessTokenExpiresIn });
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

  fastify.get('/account', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    return reply.send({
      data: await options.getAccountProfileUseCase.execute(request.user.id),
    });
  });

  fastify.patch(
    '/account',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        body: {
          type: 'object',
          minProperties: 1,
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 50 },
            avatarUrl: {
              anyOf: [
                { type: 'string', maxLength: 2048 },
                { type: 'null' },
              ],
            },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { username, avatarUrl } = request.body as {
        username?: string;
        avatarUrl?: string | null;
      };

      await options.updateAccountProfileUseCase.execute({
        userId: request.user.id,
        username,
        avatarUrl,
      });

      return reply.send({
        data: await options.getAccountProfileUseCase.execute(request.user.id),
      });
    },
  );

  fastify.get(
    '/account/subscriptions',
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: 'object',
          properties: {
            limit: { type: 'integer', minimum: 1, maximum: 50 },
          },
        },
      },
    },
    async (request, reply) => {
      const { limit } = request.query as { limit?: number };

      return reply.send({
        data: await options.getAccountSubscriptionsUseCase.execute(
          request.user.id,
          Math.min(50, Math.max(1, Number(limit ?? 20))),
        ),
      });
    },
  );

  fastify.post(
    '/account/password',
    {
      onRequest: [fastify.authenticate, fastify.csrfProtection],
      schema: {
        body: {
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string', minLength: 8, maxLength: 100 },
            newPassword: { type: 'string', minLength: 8, maxLength: 100 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { currentPassword, newPassword } = request.body as {
        currentPassword: string;
        newPassword: string;
      };

      await options.changePasswordUseCase.execute({
        userId: request.user.id,
        currentPassword,
        newPassword,
      });

      return reply.send({ data: { changed: true } });
    },
  );

  fastify.post('/auth/refresh', async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }

    const result = await options.refreshSessionUseCase.execute({ refreshToken });
    const accessToken = fastify.jwt.sign({ id: result.user.id }, { expiresIn: accessTokenExpiresIn });
    setAuthCookies(reply, accessToken, result.refreshToken);
    setCsrfCookie(reply, result.user.id);

    return reply.send({
      data: await buildAuthResponse(result.user.id, options.getCurrentUserUseCase),
    });
  });

  fastify.post(
    '/auth/verify-email',
    {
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
