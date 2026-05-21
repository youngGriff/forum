import { Infrastructure } from './createInfrastructure';
import { RegisterUserUseCase } from '../domain/use-cases/auth';
import { LoginUserUseCase } from '../domain/use-cases/auth';
import { RefreshSessionUseCase } from '../domain/use-cases/auth';
import { LogoutUserUseCase } from '../domain/use-cases/auth';
import { VerifyEmailUseCase } from '../domain/use-cases/auth';
import { ResendVerificationEmailUseCase } from '../domain/use-cases/auth';
import { RequestPasswordResetUseCase } from '../domain/use-cases/auth';
import { ResetPasswordUseCase } from '../domain/use-cases/auth';
import { GetCurrentUserUseCase } from '../domain/use-cases/auth';

import { env } from '../infrastructure/config/env';

export const createAuthUseCases = (infra: Infrastructure, config: { frontendUrl: string }) => {
  const {
    repositories: {
      userRepository,
      threadSubscriptionRepository,
      refreshTokenRepository,
      banRepository,
      emailVerificationTokenRepository,
      passwordResetTokenRepository,
      userRoleRepository,
    },
    services: {
      passwordHasher,
      refreshTokenService,
      oneTimeTokenService,
      emailService,
      fileStorage,
    },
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
    env.refreshTokenTtlDays,
  );
  const refreshSessionUseCase = new RefreshSessionUseCase(
    userRepository,
    refreshTokenRepository,
    banRepository,
    refreshTokenService,
    env.refreshTokenTtlDays,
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

  const getCurrentUserUseCase = new GetCurrentUserUseCase(
    userRepository,
    banRepository,
    userRoleRepository,
  );

  return {
    registerUserUseCase,
    loginUserUseCase,
    refreshSessionUseCase,
    logoutUserUseCase,
    verifyEmailUseCase,
    resendVerificationEmailUseCase,
    requestPasswordResetUseCase,
    resetPasswordUseCase,
    getCurrentUserUseCase,
  };
};

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;
