import { Infrastructure } from './createInfrastructure.js';
import { GetAccountProfileUseCase } from '../domain/use-cases/account/GetAccountProfileUseCase.js';
import { GetAccountSubscriptionsUseCase } from '../domain/use-cases/account/GetAccountSubscriptionsUseCase.js';
import { GetAccountSavedPostsUseCase } from '../domain/use-cases/account/GetAccountSavedPostsUseCase.js';
import { UpdateAccountProfileUseCase } from '../domain/use-cases/account/UpdateAccountProfileUseCase.js';
import { ChangePasswordUseCase } from '../domain/use-cases/account/ChangePasswordUseCase.js';
import { UploadAvatarUseCase } from '../domain/use-cases/account/UploadAvatarUseCase.js';
import { env } from '../infrastructure/config/env.js';

export const createAccountUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      userRepository,
      threadSubscriptionRepository,
      savedPostRepository,
      refreshTokenRepository,
      banRepository,
      userRoleRepository,
      fileRepository,
    },
    services: { passwordHasher, fileStorage, logger },
  } = infra;

  const getAccountProfileUseCase = new GetAccountProfileUseCase(
    userRepository,
    banRepository,
    userRoleRepository,
  );

  const getAccountSubscriptionsUseCase = new GetAccountSubscriptionsUseCase(
    threadSubscriptionRepository,
  );
  const getAccountSavedPostsUseCase = new GetAccountSavedPostsUseCase(savedPostRepository);

  const updateAccountProfileUseCase = new UpdateAccountProfileUseCase(userRepository);

  const changePasswordUseCase = new ChangePasswordUseCase(
    userRepository,
    passwordHasher,
    refreshTokenRepository,
  );

  const uploadAvatarUseCase = new UploadAvatarUseCase(
    userRepository,
    fileStorage,
    fileRepository,
    env.storage.bucket,
    logger,
  );

  return {
    getAccountProfileUseCase,
    getAccountSubscriptionsUseCase,
    getAccountSavedPostsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
    uploadAvatarUseCase,
  };
};

export type AccountUseCases = ReturnType<typeof createAccountUseCases>;
