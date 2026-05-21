import { createDb, type Db } from '../infrastructure/db';
import type { FastifyBaseLogger } from 'fastify';
import { env } from '../infrastructure/config/env';
import { DrizzleUserRepository } from '../infrastructure/repositories/DrizzleUserRepository';
import { DrizzleRefreshTokenRepository } from '../infrastructure/repositories/DrizzleRefreshTokenRepository';
import { DrizzleBanRepository } from '../infrastructure/repositories/DrizzleBanRepository';
import { DrizzleEmailVerificationTokenRepository } from '../infrastructure/repositories/DrizzleEmailVerificationTokenRepository';
import { DrizzlePasswordResetTokenRepository } from '../infrastructure/repositories/DrizzlePasswordResetTokenRepository';
import { DrizzleFileRepository } from '../infrastructure/repositories/DrizzleFileRepository';
import { DrizzleCategoryRepository } from '../infrastructure/repositories/DrizzleCategoryRepository';
import { DrizzleThreadRepository } from '../infrastructure/repositories/DrizzleThreadRepository';
import { DrizzlePostRepository } from '../infrastructure/repositories/DrizzlePostRepository';
import { DrizzleUserRoleRepository } from '../infrastructure/repositories/DrizzleUserRoleRepository';
import { DrizzleThreadSubscriptionRepository } from '../infrastructure/repositories/DrizzleThreadSubscriptionRepository';
import { DrizzleSavedPostRepository } from '../infrastructure/repositories/DrizzleSavedPostRepository';
import { DrizzleReportRepository } from '../infrastructure/repositories/DrizzleReportRepository';
import { DrizzleModerationAuditRepository } from '../infrastructure/repositories/DrizzleModerationAuditRepository';
import { DrizzleNotificationRepository } from '../infrastructure/repositories/DrizzleNotificationRepository';
import { DrizzleNotificationPreferencesRepository } from '../infrastructure/repositories/DrizzleNotificationPreferencesRepository';
import { DrizzleReactionRepository } from '../infrastructure/repositories/DrizzleReactionRepository';
import { DrizzleUnitOfWork } from '../infrastructure/db/DrizzleUnitOfWork';
import { BcryptPasswordHasher } from '../infrastructure/services/BcryptPasswordHasher';
import { CryptoRefreshTokenService } from '../infrastructure/services/CryptoRefreshTokenService';
import { CryptoOneTimeTokenService } from '../infrastructure/services/CryptoOneTimeTokenService';
import { FastifyLoggerAdapter } from '../infrastructure/services/FastifyLoggerAdapter';
import { PermissionService } from '../infrastructure/services/PermissionService';
import { createEmailService } from '../infrastructure/factories/createEmailService';
import { createFileStorage } from '../infrastructure/factories/createFileStorage';
import { S3FileTransformationService } from '../infrastructure/services/S3FileTransformationService';
import { SocketIoRealtimeService } from '../infrastructure/services/SocketIoRealtimeService';
import { WebSocketNotificationService } from '../infrastructure/services/WebSocketNotificationService';

export const createInfrastructure = (connectionString: string, appLogger: FastifyBaseLogger) => {
  const db = createDb(connectionString, {
    logger: appLogger,
    logQueries: env.dbLogQueries,
  });

  const userRepository = new DrizzleUserRepository(db);
  const refreshTokenRepository = new DrizzleRefreshTokenRepository(db);
  const banRepository = new DrizzleBanRepository(db);
  const emailVerificationTokenRepository = new DrizzleEmailVerificationTokenRepository(db);
  const passwordResetTokenRepository = new DrizzlePasswordResetTokenRepository(db);
  const fileRepository = new DrizzleFileRepository(db);
  const categoryRepository = new DrizzleCategoryRepository(db);
  const threadRepository = new DrizzleThreadRepository(db);
  const postRepository = new DrizzlePostRepository(db);
  const reactionRepository = new DrizzleReactionRepository(db);
  const userRoleRepository = new DrizzleUserRoleRepository(db);
  const threadSubscriptionRepository = new DrizzleThreadSubscriptionRepository(db);
  const savedPostRepository = new DrizzleSavedPostRepository(db);
  const reportRepository = new DrizzleReportRepository(db);
  const moderationAuditRepository = new DrizzleModerationAuditRepository(db);
  const notificationRepository = new DrizzleNotificationRepository(db);
  const notificationPreferencesRepository = new DrizzleNotificationPreferencesRepository(db);

  const passwordHasher = new BcryptPasswordHasher();
  const refreshTokenService = new CryptoRefreshTokenService();
  const oneTimeTokenService = new CryptoOneTimeTokenService();
  const emailService = createEmailService();
  const fileStorage = createFileStorage();
  const fileTransformationService = new S3FileTransformationService();
  const logger = new FastifyLoggerAdapter(appLogger);
  const permissionService = new PermissionService();
  const realtimeService = new SocketIoRealtimeService();
  const notificationService = new WebSocketNotificationService(
    notificationRepository,
    notificationPreferencesRepository,
    realtimeService,
  );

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
      fileRepository,
      categoryRepository,
      threadRepository,
      postRepository,
      reactionRepository,
      userRoleRepository,
      threadSubscriptionRepository,
      savedPostRepository,
      reportRepository,
      moderationAuditRepository,
      notificationRepository,
      notificationPreferencesRepository,
    },
    services: {
      passwordHasher,
      refreshTokenService,
      oneTimeTokenService,
      emailService,
      fileStorage,
      fileTransformationService,
      logger,
      permissionService,
      realtimeService,
      notificationService,
    },
    uow,
  };
};

export type Infrastructure = ReturnType<typeof createInfrastructure>;
