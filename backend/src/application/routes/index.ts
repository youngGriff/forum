import { FastifyPluginAsync } from 'fastify';
import { authRoutes } from './auth.routes';
import { forumRoutes } from './forum.routes';
import { LoginUserUseCase } from '../../domain/use-cases/LoginUserUseCase';
import { LogoutUserUseCase } from '../../domain/use-cases/LogoutUserUseCase';
import { RefreshSessionUseCase } from '../../domain/use-cases/RefreshSessionUseCase';
import { RegisterUserUseCase } from '../../domain/use-cases/RegisterUserUseCase';
import { VerifyEmailUseCase } from '../../domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../../domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../../domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../../domain/use-cases/ResetPasswordUseCase';
import { GetCategoriesUseCase } from '../../domain/use-cases/GetCategoriesUseCase';
import { GetCategoryThreadsUseCase } from '../../domain/use-cases/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from '../../domain/use-cases/CreateThreadUseCase';
import { GetThreadUseCase } from '../../domain/use-cases/GetThreadUseCase';
import { CreateCategoryUseCase } from '../../domain/use-cases/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from '../../domain/use-cases/UpdateCategoryUseCase';
import { IsAdminUseCase } from '../../domain/use-cases/IsAdminUseCase';
import { CreatePostUseCase } from '../../domain/use-cases/CreatePostUseCase';
import { DeletePostUseCase } from '../../domain/use-cases/DeletePostUseCase';
import { DeleteThreadUseCase } from '../../domain/use-cases/DeleteThreadUseCase';

type ApiRoutesOptions = {
  registerUserUseCase: RegisterUserUseCase;
  loginUserUseCase: LoginUserUseCase;
  refreshSessionUseCase: RefreshSessionUseCase;
  logoutUserUseCase: LogoutUserUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  resendVerificationEmailUseCase: ResendVerificationEmailUseCase;
  requestPasswordResetUseCase: RequestPasswordResetUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  isAdminUseCase: IsAdminUseCase;
  getCategoriesUseCase: GetCategoriesUseCase;
  getCategoryThreadsUseCase: GetCategoryThreadsUseCase;
  createThreadUseCase: CreateThreadUseCase;
  getThreadUseCase: GetThreadUseCase;
  createCategoryUseCase: CreateCategoryUseCase;
  updateCategoryUseCase: UpdateCategoryUseCase;
  createPostUseCase: CreatePostUseCase;
  deletePostUseCase: DeletePostUseCase;
  deleteThreadUseCase: DeleteThreadUseCase;
};

export const apiRoutes: FastifyPluginAsync<ApiRoutesOptions> = async (fastify, options) => {
  const {
    registerUserUseCase,
    loginUserUseCase,
    refreshSessionUseCase,
    logoutUserUseCase,
    verifyEmailUseCase,
    resendVerificationEmailUseCase,
    requestPasswordResetUseCase,
    resetPasswordUseCase,
    isAdminUseCase,
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    createThreadUseCase,
    getThreadUseCase,
    createCategoryUseCase,
    updateCategoryUseCase,
    createPostUseCase,
    deletePostUseCase,
    deleteThreadUseCase,
  } = options;

  await fastify.register(authRoutes, {
    registerUserUseCase,
    loginUserUseCase,
    refreshSessionUseCase,
    logoutUserUseCase,
    verifyEmailUseCase,
    resendVerificationEmailUseCase,
    requestPasswordResetUseCase,
    resetPasswordUseCase,
    isAdminUseCase,
  });

  await fastify.register(forumRoutes, {
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    createThreadUseCase,
    getThreadUseCase,
    createCategoryUseCase,
    updateCategoryUseCase,
    createPostUseCase,
    deletePostUseCase,
    deleteThreadUseCase,
  });
};
