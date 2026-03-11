import { Infrastructure } from './createInfrastructure';
import { RegisterUserUseCase } from '../domain/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '../domain/use-cases/LoginUserUseCase';
import { RefreshSessionUseCase } from '../domain/use-cases/RefreshSessionUseCase';
import { LogoutUserUseCase } from '../domain/use-cases/LogoutUserUseCase';
import { VerifyEmailUseCase } from '../domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../domain/use-cases/ResetPasswordUseCase';
import { GetCategoriesUseCase } from '../domain/use-cases/GetCategoriesUseCase';
import { GetCategoryThreadsUseCase } from '../domain/use-cases/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from '../domain/use-cases/CreateThreadUseCase';
import { GetThreadUseCase } from '../domain/use-cases/GetThreadUseCase';
import { CreateCategoryUseCase } from '../domain/use-cases/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from '../domain/use-cases/UpdateCategoryUseCase';
import { IsAdminUseCase } from '../domain/use-cases/IsAdminUseCase';
import { GetModeratorCategoryIdsUseCase } from '../domain/use-cases/GetModeratorCategoryIdsUseCase';
import { CreatePostUseCase } from '../domain/use-cases/CreatePostUseCase';
import { DeletePostUseCase } from '../domain/use-cases/DeletePostUseCase';
import { DeleteThreadUseCase } from '../domain/use-cases/DeleteThreadUseCase';
import { ReportPostUseCase } from '../domain/use-cases/ReportPostUseCase';
import { GetReportsUseCase } from '../domain/use-cases/GetReportsUseCase';
import { GetReportDetailsUseCase } from '../domain/use-cases/GetReportDetailsUseCase';
import { ResolveReportUseCase } from '../domain/use-cases/ResolveReportUseCase';
import { DismissReportUseCase } from '../domain/use-cases/DismissReportUseCase';
import { BanUserUseCase } from '../domain/use-cases/BanUserUseCase';
import { UnbanUserUseCase } from '../domain/use-cases/UnbanUserUseCase';
import { GetUserBansUseCase } from '../domain/use-cases/GetUserBansUseCase';
import { LockThreadUseCase } from '../domain/use-cases/LockThreadUseCase';
import { UnlockThreadUseCase } from '../domain/use-cases/UnlockThreadUseCase';
import { PinThreadUseCase } from '../domain/use-cases/PinThreadUseCase';
import { UnpinThreadUseCase } from '../domain/use-cases/UnpinThreadUseCase';

export const createUseCases = (infra: Infrastructure, config: { frontendUrl: string }) => {
  const {
    repositories: {
      userRepository,
      refreshTokenRepository,
      banRepository,
      emailVerificationTokenRepository,
      passwordResetTokenRepository,
      categoryRepository,
      threadRepository,
      postRepository,
      userRoleRepository,
      reportRepository,
    },
    services: { passwordHasher, refreshTokenService, oneTimeTokenService, emailService, permissionService },
    uow,
  } = infra;

  const registerUserUseCase = new RegisterUserUseCase(
    userRepository,
    passwordHasher,
    emailVerificationTokenRepository,
    oneTimeTokenService,
    emailService,
    config.frontendUrl,
  );
  const loginUserUseCase = new LoginUserUseCase(
    userRepository,
    refreshTokenRepository,
    banRepository,
    passwordHasher,
    refreshTokenService,
  );
  const refreshSessionUseCase = new RefreshSessionUseCase(
    userRepository,
    refreshTokenRepository,
    banRepository,
    refreshTokenService,
  );
  const logoutUserUseCase = new LogoutUserUseCase(refreshTokenRepository, refreshTokenService);
  const verifyEmailUseCase = new VerifyEmailUseCase(
    userRepository,
    emailVerificationTokenRepository,
    oneTimeTokenService,
  );
  const resendVerificationEmailUseCase = new ResendVerificationEmailUseCase(
    userRepository,
    emailVerificationTokenRepository,
    oneTimeTokenService,
    emailService,
    config.frontendUrl,
  );
  const requestPasswordResetUseCase = new RequestPasswordResetUseCase(
    userRepository,
    passwordResetTokenRepository,
    oneTimeTokenService,
    emailService,
    config.frontendUrl,
  );
  const resetPasswordUseCase = new ResetPasswordUseCase(
    userRepository,
    passwordResetTokenRepository,
    refreshTokenRepository,
    oneTimeTokenService,
    passwordHasher,
  );

  const isAdminUseCase = new IsAdminUseCase(userRoleRepository);
  const getModeratorCategoryIdsUseCase = new GetModeratorCategoryIdsUseCase(userRoleRepository);

  const getCategoriesUseCase = new GetCategoriesUseCase(categoryRepository);
  const getCategoryThreadsUseCase = new GetCategoryThreadsUseCase(
    categoryRepository,
    threadRepository,
    userRepository,
  );
  const createThreadUseCase = new CreateThreadUseCase(
    threadRepository,
    categoryRepository,
    userRepository,
    banRepository,
  );
  const getThreadUseCase = new GetThreadUseCase(
    threadRepository,
    postRepository,
    categoryRepository,
    userRepository,
  );
  const createCategoryUseCase = new CreateCategoryUseCase(categoryRepository, userRoleRepository);
  const updateCategoryUseCase = new UpdateCategoryUseCase(categoryRepository, userRoleRepository);

  const createPostUseCase = new CreatePostUseCase(uow, userRepository, banRepository);
  const deletePostUseCase = new DeletePostUseCase(
    postRepository,
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const deleteThreadUseCase = new DeleteThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const reportPostUseCase = new ReportPostUseCase(postRepository, reportRepository, banRepository);

  const getReportsUseCase = new GetReportsUseCase(reportRepository, userRoleRepository, permissionService);
  const getReportDetailsUseCase = new GetReportDetailsUseCase(
    reportRepository,
    userRepository,
    userRoleRepository,
    permissionService,
  );
  const resolveReportUseCase = new ResolveReportUseCase(reportRepository, userRoleRepository, permissionService);
  const dismissReportUseCase = new DismissReportUseCase(reportRepository, userRoleRepository, permissionService);

  const banUserUseCase = new BanUserUseCase(
    userRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    refreshTokenRepository,
  );
  const unbanUserUseCase = new UnbanUserUseCase(banRepository, userRoleRepository, permissionService);
  const getUserBansUseCase = new GetUserBansUseCase(banRepository, userRoleRepository, permissionService);

  const lockThreadUseCase = new LockThreadUseCase(threadRepository, userRoleRepository, permissionService, banRepository);
  const unlockThreadUseCase = new UnlockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const pinThreadUseCase = new PinThreadUseCase(threadRepository, userRoleRepository, permissionService, banRepository);
  const unpinThreadUseCase = new UnpinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );

  return {
    // auth
    registerUserUseCase,
    loginUserUseCase,
    refreshSessionUseCase,
    logoutUserUseCase,
    verifyEmailUseCase,
    resendVerificationEmailUseCase,
    requestPasswordResetUseCase,
    resetPasswordUseCase,
    isAdminUseCase,
    getModeratorCategoryIdsUseCase,

    // forum
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    createThreadUseCase,
    getThreadUseCase,
    createCategoryUseCase,
    updateCategoryUseCase,
    createPostUseCase,
    deletePostUseCase,
    deleteThreadUseCase,
    reportPostUseCase,

    // moderation
    getReportsUseCase,
    getReportDetailsUseCase,
    resolveReportUseCase,
    dismissReportUseCase,
    banUserUseCase,
    unbanUserUseCase,
    getUserBansUseCase,
    lockThreadUseCase,
    unlockThreadUseCase,
    pinThreadUseCase,
    unpinThreadUseCase,
  };
};

export type UseCases = ReturnType<typeof createUseCases>;

