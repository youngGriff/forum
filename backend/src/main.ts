import dotenv from 'dotenv';
import Fastify from 'fastify';
import { sql } from 'drizzle-orm';
import { createDb, type Db } from './infrastructure/db';
import { corsPlugin } from './infrastructure/plugins/cors.plugin';
import { csrfPlugin } from './infrastructure/plugins/csrf.plugin';
import { authPlugin } from './infrastructure/plugins/auth.plugin';
import { DrizzleUserRepository } from './infrastructure/repositories/DrizzleUserRepository';
import { DrizzleRefreshTokenRepository } from './infrastructure/repositories/DrizzleRefreshTokenRepository';
import { DrizzleBanRepository } from './infrastructure/repositories/DrizzleBanRepository';
import { DrizzleEmailVerificationTokenRepository } from './infrastructure/repositories/DrizzleEmailVerificationTokenRepository';
import { DrizzlePasswordResetTokenRepository } from './infrastructure/repositories/DrizzlePasswordResetTokenRepository';
import { DrizzleCategoryRepository } from './infrastructure/repositories/DrizzleCategoryRepository';
import { DrizzleThreadRepository } from './infrastructure/repositories/DrizzleThreadRepository';
import { DrizzlePostRepository } from './infrastructure/repositories/DrizzlePostRepository';
import { DrizzleUserRoleRepository } from './infrastructure/repositories/DrizzleUserRoleRepository';
import { DrizzleThreadSubscriptionRepository } from './infrastructure/repositories/DrizzleThreadSubscriptionRepository';
import { DrizzleReportRepository } from './infrastructure/repositories/DrizzleReportRepository';
import { BcryptPasswordHasher } from './infrastructure/services/BcryptPasswordHasher';
import { CryptoRefreshTokenService } from './infrastructure/services/CryptoRefreshTokenService';
import { CryptoOneTimeTokenService } from './infrastructure/services/CryptoOneTimeTokenService';
import { createEmailService } from './infrastructure/factories/createEmailService';
import { getFrontendUrl } from './infrastructure/config/getFrontendUrl';
import { RegisterUserUseCase } from './domain/use-cases/RegisterUserUseCase';
import { LoginUserUseCase } from './domain/use-cases/LoginUserUseCase';
import { RefreshSessionUseCase } from './domain/use-cases/RefreshSessionUseCase';
import { LogoutUserUseCase } from './domain/use-cases/LogoutUserUseCase';
import { VerifyEmailUseCase } from './domain/use-cases/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from './domain/use-cases/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from './domain/use-cases/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from './domain/use-cases/ResetPasswordUseCase';
import { GetCategoriesUseCase } from './domain/use-cases/GetCategoriesUseCase';
import { GetCategoryThreadsUseCase } from './domain/use-cases/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from './domain/use-cases/CreateThreadUseCase';
import { GetThreadUseCase } from './domain/use-cases/GetThreadUseCase';
import { CreateCategoryUseCase } from './domain/use-cases/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from './domain/use-cases/UpdateCategoryUseCase';
import { IsAdminUseCase } from './domain/use-cases/IsAdminUseCase';
import { CreatePostUseCase } from './domain/use-cases/CreatePostUseCase';
import { DeletePostUseCase } from './domain/use-cases/DeletePostUseCase';
import { DeleteThreadUseCase } from './domain/use-cases/DeleteThreadUseCase';
import { GetModeratorCategoryIdsUseCase } from './domain/use-cases/GetModeratorCategoryIdsUseCase';
import { ReportPostUseCase } from './domain/use-cases/ReportPostUseCase';
import { GetReportsUseCase } from './domain/use-cases/GetReportsUseCase';
import { ResolveReportUseCase } from './domain/use-cases/ResolveReportUseCase';
import { DismissReportUseCase } from './domain/use-cases/DismissReportUseCase';
import { BanUserUseCase } from './domain/use-cases/BanUserUseCase';
import { UnbanUserUseCase } from './domain/use-cases/UnbanUserUseCase';
import { GetUserBansUseCase } from './domain/use-cases/GetUserBansUseCase';
import { LockThreadUseCase } from './domain/use-cases/LockThreadUseCase';
import { UnlockThreadUseCase } from './domain/use-cases/UnlockThreadUseCase';
import { PinThreadUseCase } from './domain/use-cases/PinThreadUseCase';
import { UnpinThreadUseCase } from './domain/use-cases/UnpinThreadUseCase';
import { GetReportDetailsUseCase } from './domain/use-cases/GetReportDetailsUseCase';
import { apiRoutes } from './application/routes';
import { registerGlobalErrorHandlers } from './application/errors/globalErrorHandler';
import { DrizzleUnitOfWork } from './infrastructure/db/DrizzleUnitOfWork';
import { PermissionService } from './infrastructure/services/PermissionService';

dotenv.config();
dotenv.config({ path: '../.env' });

const app = Fastify({
  logger: true,
  ajv: {
    customOptions: {
      allErrors: true,
    },
  },
});
registerGlobalErrorHandlers(app);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}
const frontendUrl = getFrontendUrl();
const db = createDb(connectionString);

const build = async () => {
  await app.register(corsPlugin);
  await app.register(csrfPlugin);
  await app.register(authPlugin);

  const userRepository = new DrizzleUserRepository(db);
  const refreshTokenRepository = new DrizzleRefreshTokenRepository(db);
  const banRepository = new DrizzleBanRepository(db);
  const emailVerificationTokenRepository = new DrizzleEmailVerificationTokenRepository(db);
  const passwordResetTokenRepository = new DrizzlePasswordResetTokenRepository(db);
  const categoryRepository = new DrizzleCategoryRepository(db);
  const threadRepository = new DrizzleThreadRepository(db);
  const postRepository = new DrizzlePostRepository(db);
  const userRoleRepository = new DrizzleUserRoleRepository(db);
  const passwordHasher = new BcryptPasswordHasher();
  const reportRepository = new DrizzleReportRepository(db);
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

  const registerUserUseCase = new RegisterUserUseCase(
    userRepository,
    passwordHasher,
    emailVerificationTokenRepository,
    oneTimeTokenService,
    emailService,
    frontendUrl,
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
    frontendUrl,
  );
  const requestPasswordResetUseCase = new RequestPasswordResetUseCase(
    userRepository,
    passwordResetTokenRepository,
    oneTimeTokenService,
    emailService,
    frontendUrl,
  );
  const resetPasswordUseCase = new ResetPasswordUseCase(
    userRepository,
    passwordResetTokenRepository,
    refreshTokenRepository,
    oneTimeTokenService,
    passwordHasher,
  );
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
  const isAdminUseCase = new IsAdminUseCase(userRoleRepository);
  const getModeratorCategoryIdsUseCase = new GetModeratorCategoryIdsUseCase(userRoleRepository);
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
  const resolveReportUseCase = new ResolveReportUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
  );
  const dismissReportUseCase = new DismissReportUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
  );
  const banUserUseCase = new BanUserUseCase(
    userRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    refreshTokenRepository,
  );
  const unbanUserUseCase = new UnbanUserUseCase(banRepository, userRoleRepository, permissionService);
  const getUserBansUseCase = new GetUserBansUseCase(banRepository, userRoleRepository, permissionService);
  const lockThreadUseCase = new LockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const unlockThreadUseCase = new UnlockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const pinThreadUseCase = new PinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const unpinThreadUseCase = new UnpinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );

  await app.register(apiRoutes, {
    prefix: '/api/v1',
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
  });
};

app.get('/health', async (_request, reply) => {
  const uptime = process.uptime();
  try {
    await db.execute(sql`select 1`);
    return { status: 'ok', db: 'ok', uptime };
  } catch {
    return reply.code(503).send({ status: 'error', db: 'error', uptime });
  }
});

const start = async () => {
  await build();
  const port = Number(process.env.PORT ?? 3000);
  try {
    await app.listen({ port, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
