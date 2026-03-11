import { Infrastructure } from './createInfrastructure';
import { RegisterUserUseCase } from '../domain/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '../domain/use-cases/LoginUserUseCase';
import { RefreshSessionUseCase } from '../domain/use-cases/RefreshSessionUseCase';
import { LogoutUserUseCase } from '../domain/use-cases/LogoutUserUseCase';
import { VerifyEmailUseCase } from '../domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../domain/use-cases/ResetPasswordUseCase';
import { IsAdminUseCase } from '../domain/use-cases/IsAdminUseCase';
import { GetModeratorCategoryIdsUseCase } from '../domain/use-cases/GetModeratorCategoryIdsUseCase';

export const createAuthUseCases = (infra: Infrastructure, config: { frontendUrl: string }) => {
  const {
    repositories: {
      userRepository,
      refreshTokenRepository,
      banRepository,
      emailVerificationTokenRepository,
      passwordResetTokenRepository,
      userRoleRepository,
    },
    services: { passwordHasher, refreshTokenService, oneTimeTokenService, emailService },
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

  return {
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
  };
};

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;

