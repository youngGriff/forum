import { createDb, type Db } from '../infrastructure/db';
import { DrizzleUserRepository } from '../infrastructure/repositories/DrizzleUserRepository';
import { DrizzleRefreshTokenRepository } from '../infrastructure/repositories/DrizzleRefreshTokenRepository';
import { DrizzleBanRepository } from '../infrastructure/repositories/DrizzleBanRepository';
import { DrizzleEmailVerificationTokenRepository } from '../infrastructure/repositories/DrizzleEmailVerificationTokenRepository';
import { DrizzlePasswordResetTokenRepository } from '../infrastructure/repositories/DrizzlePasswordResetTokenRepository';
import { DrizzleCategoryRepository } from '../infrastructure/repositories/DrizzleCategoryRepository';
import { DrizzleThreadRepository } from '../infrastructure/repositories/DrizzleThreadRepository';
import { DrizzlePostRepository } from '../infrastructure/repositories/DrizzlePostRepository';
import { DrizzleUserRoleRepository } from '../infrastructure/repositories/DrizzleUserRoleRepository';
import { DrizzleThreadSubscriptionRepository } from '../infrastructure/repositories/DrizzleThreadSubscriptionRepository';
import { DrizzleReportRepository } from '../infrastructure/repositories/DrizzleReportRepository';
import { DrizzleUnitOfWork } from '../infrastructure/db/DrizzleUnitOfWork';
import { BcryptPasswordHasher } from '../infrastructure/services/BcryptPasswordHasher';
import { CryptoRefreshTokenService } from '../infrastructure/services/CryptoRefreshTokenService';
import { CryptoOneTimeTokenService } from '../infrastructure/services/CryptoOneTimeTokenService';
import { PermissionService } from '../infrastructure/services/PermissionService';
import { createEmailService } from '../infrastructure/factories/createEmailService';

export const createInfrastructure = (connectionString: string) => {
  const db = createDb(connectionString);

  const userRepository = new DrizzleUserRepository(db);
  const refreshTokenRepository = new DrizzleRefreshTokenRepository(db);
  const banRepository = new DrizzleBanRepository(db);
  const emailVerificationTokenRepository = new DrizzleEmailVerificationTokenRepository(db);
  const passwordResetTokenRepository = new DrizzlePasswordResetTokenRepository(db);
  const categoryRepository = new DrizzleCategoryRepository(db);
  const threadRepository = new DrizzleThreadRepository(db);
  const postRepository = new DrizzlePostRepository(db);
  const userRoleRepository = new DrizzleUserRoleRepository(db);
  const reportRepository = new DrizzleReportRepository(db);

  const passwordHasher = new BcryptPasswordHasher();
  const refreshTokenService = new CryptoRefreshTokenService();
  const oneTimeTokenService = new CryptoOneTimeTokenService();
  const emailService = createEmailService();
  const permissionService = new PermissionService();

  const uow = new DrizzleUnitOfWork(db, (dbOrTx: Db) => ({
    postRepository: new DrizzlePostRepository(dbOrTx),
    threadRepository: new DrizzleThreadRepository(dbOrTx),
    categoryRepository: new DrizzleCategoryRepository(dbOrTx),
    threadSubscriptionRepository: new DrizzleThreadSubscriptionRepository(dbOrTx),
  }));

  return {
    db,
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
    services: {
      passwordHasher,
      refreshTokenService,
      oneTimeTokenService,
      emailService,
      permissionService,
    },
    uow,
  };
};

export type Infrastructure = ReturnType<typeof createInfrastructure>;

