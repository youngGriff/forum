import { Infrastructure } from './createInfrastructure';
import { RegisterUserUseCase } from '../domain/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from '../domain/use-cases/LoginUserUseCase';
import { RefreshSessionUseCase } from '../domain/use-cases/RefreshSessionUseCase';
import { LogoutUserUseCase } from '../domain/use-cases/LogoutUserUseCase';
import { VerifyEmailUseCase } from '../domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../domain/use-cases/ResetPasswordUseCase';
import { GetCurrentUserUseCase } from '../domain/use-cases/GetCurrentUserUseCase';
import { GetAccountProfileUseCase } from '../domain/use-cases/GetAccountProfileUseCase';
import { GetAccountSubscriptionsUseCase } from '../domain/use-cases/GetAccountSubscriptionsUseCase';
import { UpdateAccountProfileUseCase } from '../domain/use-cases/UpdateAccountProfileUseCase';
import { ChangePasswordUseCase } from '../domain/use-cases/ChangePasswordUseCase';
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
  const getAccountProfileUseCase = new GetAccountProfileUseCase(
    userRepository,
    banRepository,
    userRoleRepository,
  );
  const getAccountSubscriptionsUseCase = new GetAccountSubscriptionsUseCase(
    threadSubscriptionRepository,
  );
  const updateAccountProfileUseCase = new UpdateAccountProfileUseCase(userRepository);
  const changePasswordUseCase = new ChangePasswordUseCase(
    userRepository,
    passwordHasher,
    refreshTokenRepository,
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
    getAccountProfileUseCase,
    getAccountSubscriptionsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
  };
};

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;
