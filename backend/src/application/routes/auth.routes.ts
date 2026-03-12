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
import { IsAdminUseCase } from '../../domain/use-cases/IsAdminUseCase';
import { GetModeratorCategoryIdsUseCase } from '../../domain/use-cases/GetModeratorCategoryIdsUseCase';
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
  isAdminUseCase: IsAdminUseCase;
  getModeratorCategoryIdsUseCase: GetModeratorCategoryIdsUseCase;
};

const cookieBase = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict' as const,
};

const setAuthCookies = (reply: FastifyReply, accessToken: string, refreshToken: string) => {
  reply.setCookie('accessToken', accessToken, {
    ...cookieBase,
    path: '/',
    maxAge: 60 * 15,
  });
  reply.setCookie('refreshToken', refreshToken, {
    ...cookieBase,
    path: '/api/v1/auth/refresh',
    maxAge: 60 * 60 * 24 * 7,
  });
};

const clearAuthCookies = (reply: FastifyReply) => {
  reply.clearCookie('accessToken', { ...cookieBase, path: '/' });
  reply.clearCookie('refreshToken', { ...cookieBase, path: '/api/v1/auth/refresh' });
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

      const accessToken = fastify.jwt.sign({ id: result.user.id }, { expiresIn: '15m' });
      setAuthCookies(reply, accessToken, result.refreshToken);
      const csrfToken = reply.generateCsrf({ userInfo: result.user.id });
      const isAdmin = await options.isAdminUseCase.execute(result.user.id);
      const moderatorCategoryIds = await options.getModeratorCategoryIdsUseCase.execute(
        result.user.id,
      );

      return reply.send({
        data: {
          user: result.user,
          activeBan: result.activeBan,
          csrfToken,
          isAdmin,
          moderatorCategoryIds,
        },
      });
    },
  );

  fastify.post('/auth/refresh', async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }

    const result = await options.refreshSessionUseCase.execute({ refreshToken });
    const accessToken = fastify.jwt.sign({ id: result.user.id }, { expiresIn: '15m' });
    setAuthCookies(reply, accessToken, result.refreshToken);
    const csrfToken = reply.generateCsrf({ userInfo: result.user.id });
    const isAdmin = await options.isAdminUseCase.execute(result.user.id);
    const moderatorCategoryIds = await options.getModeratorCategoryIdsUseCase.execute(
      result.user.id,
    );

    return reply.send({
      data: {
        user: result.user,
        activeBan: result.activeBan,
        csrfToken,
        isAdmin,
        moderatorCategoryIds,
      },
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
