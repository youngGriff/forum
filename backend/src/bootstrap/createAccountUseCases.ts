import { Infrastructure } from './createInfrastructure';
import { GetAccountProfileUseCase } from '../domain/use-cases/account';
import { GetAccountSubscriptionsUseCase } from '../domain/use-cases/account';
import { GetAccountSavedPostsUseCase } from '../domain/use-cases/account';
import { UpdateAccountProfileUseCase } from '../domain/use-cases/account';
import { ChangePasswordUseCase } from '../domain/use-cases/account';
import { UploadAvatarUseCase } from '../domain/use-cases/account';
import { env } from '../infrastructure/config/env';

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
    services: { passwordHasher, fileStorage, fileTransformationService, logger },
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
    fileTransformationService,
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
