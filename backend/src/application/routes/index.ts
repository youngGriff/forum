import { FastifyPluginAsync } from 'fastify';
import { authRoutes } from './auth.routes';
import { forumRoutes } from './forum.routes';
import { moderationRoutes } from './moderation.routes';
import { notificationsRoutes } from './notifications.routes';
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
import { CreatePostUseCase } from '../../domain/use-cases/CreatePostUseCase';
import { UpdatePostUseCase } from '../../domain/use-cases/UpdatePostUseCase';
import { ReactToPostUseCase } from '../../domain/use-cases/ReactToPostUseCase';
import { RemoveReactionUseCase } from '../../domain/use-cases/RemoveReactionUseCase';
import { DeletePostUseCase } from '../../domain/use-cases/DeletePostUseCase';
import { DeleteThreadUseCase } from '../../domain/use-cases/DeleteThreadUseCase';
import { ReportPostUseCase } from '../../domain/use-cases/ReportPostUseCase';
import { SubscribeToThreadUseCase } from '../../domain/use-cases/SubscribeToThreadUseCase';
import { UnsubscribeFromThreadUseCase } from '../../domain/use-cases/UnsubscribeFromThreadUseCase';
import { GetReportsUseCase } from '../../domain/use-cases/GetReportsUseCase';
import { ResolveReportUseCase } from '../../domain/use-cases/ResolveReportUseCase';
import { DismissReportUseCase } from '../../domain/use-cases/DismissReportUseCase';
import { BanUserUseCase } from '../../domain/use-cases/BanUserUseCase';
import { UnbanUserUseCase } from '../../domain/use-cases/UnbanUserUseCase';
import { GetUserBansUseCase } from '../../domain/use-cases/GetUserBansUseCase';
import { LockThreadUseCase } from '../../domain/use-cases/LockThreadUseCase';
import { UnlockThreadUseCase } from '../../domain/use-cases/UnlockThreadUseCase';
import { PinThreadUseCase } from '../../domain/use-cases/PinThreadUseCase';
import { UnpinThreadUseCase } from '../../domain/use-cases/UnpinThreadUseCase';
import { GetReportDetailsUseCase } from '../../domain/use-cases/GetReportDetailsUseCase';
import { AssignRoleUseCase } from '../../domain/use-cases/AssignRoleUseCase';
import { RevokeRoleUseCase } from '../../domain/use-cases/RevokeRoleUseCase';
import { GetNotificationsUseCase } from '../../domain/use-cases/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../../domain/use-cases/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../../domain/use-cases/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../../domain/use-cases/MarkNotificationReadUseCase';
import { GetCurrentUserUseCase } from '../../domain/use-cases/GetCurrentUserUseCase';
import { GetAccountProfileUseCase } from '../../domain/use-cases/GetAccountProfileUseCase';
import { GetAccountSubscriptionsUseCase } from '../../domain/use-cases/GetAccountSubscriptionsUseCase';
import { UpdateAccountProfileUseCase } from '../../domain/use-cases/UpdateAccountProfileUseCase';
import { ChangePasswordUseCase } from '../../domain/use-cases/ChangePasswordUseCase';

type ApiRoutesOptions = {
  registerUserUseCase: RegisterUserUseCase;
  loginUserUseCase: LoginUserUseCase;
  refreshSessionUseCase: RefreshSessionUseCase;
  logoutUserUseCase: LogoutUserUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  resendVerificationEmailUseCase: ResendVerificationEmailUseCase;
  requestPasswordResetUseCase: RequestPasswordResetUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  getCurrentUserUseCase: GetCurrentUserUseCase;
  getAccountProfileUseCase: GetAccountProfileUseCase;
  getAccountSubscriptionsUseCase: GetAccountSubscriptionsUseCase;
  updateAccountProfileUseCase: UpdateAccountProfileUseCase;
  changePasswordUseCase: ChangePasswordUseCase;
  getCategoriesUseCase: GetCategoriesUseCase;
  getCategoryThreadsUseCase: GetCategoryThreadsUseCase;
  createThreadUseCase: CreateThreadUseCase;
  getThreadUseCase: GetThreadUseCase;
  createCategoryUseCase: CreateCategoryUseCase;
  updateCategoryUseCase: UpdateCategoryUseCase;
  createPostUseCase: CreatePostUseCase;
  updatePostUseCase: UpdatePostUseCase;
  reactToPostUseCase: ReactToPostUseCase;
  removeReactionUseCase: RemoveReactionUseCase;
  deletePostUseCase: DeletePostUseCase;
  deleteThreadUseCase: DeleteThreadUseCase;
  reportPostUseCase: ReportPostUseCase;
  subscribeToThreadUseCase: SubscribeToThreadUseCase;
  unsubscribeFromThreadUseCase: UnsubscribeFromThreadUseCase;
  getReportsUseCase: GetReportsUseCase;
  getReportDetailsUseCase: GetReportDetailsUseCase;
  resolveReportUseCase: ResolveReportUseCase;
  dismissReportUseCase: DismissReportUseCase;
  banUserUseCase: BanUserUseCase;
  unbanUserUseCase: UnbanUserUseCase;
  getUserBansUseCase: GetUserBansUseCase;
  lockThreadUseCase: LockThreadUseCase;
  unlockThreadUseCase: UnlockThreadUseCase;
  pinThreadUseCase: PinThreadUseCase;
  unpinThreadUseCase: UnpinThreadUseCase;
  assignRoleUseCase: AssignRoleUseCase;
  revokeRoleUseCase: RevokeRoleUseCase;
  getNotificationsUseCase: GetNotificationsUseCase;
  getUnreadNotificationCountUseCase: GetUnreadNotificationCountUseCase;
  markAllNotificationsReadUseCase: MarkAllNotificationsReadUseCase;
  markNotificationReadUseCase: MarkNotificationReadUseCase;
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
    getCurrentUserUseCase,
    getAccountProfileUseCase,
    getAccountSubscriptionsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    createThreadUseCase,
    getThreadUseCase,
    createCategoryUseCase,
    updateCategoryUseCase,
    createPostUseCase,
    updatePostUseCase,
    reactToPostUseCase,
    removeReactionUseCase,
    deletePostUseCase,
    deleteThreadUseCase,
    reportPostUseCase,
    subscribeToThreadUseCase,
    unsubscribeFromThreadUseCase,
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
    assignRoleUseCase,
    revokeRoleUseCase,
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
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
    getCurrentUserUseCase,
    getAccountProfileUseCase,
    getAccountSubscriptionsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
  });

  await fastify.register(forumRoutes, {
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    createThreadUseCase,
    getThreadUseCase,
    createCategoryUseCase,
    updateCategoryUseCase,
    createPostUseCase,
    updatePostUseCase,
    reactToPostUseCase,
    removeReactionUseCase,
    deletePostUseCase,
    deleteThreadUseCase,
    reportPostUseCase,
    subscribeToThreadUseCase,
    unsubscribeFromThreadUseCase,
  });

  await fastify.register(notificationsRoutes, {
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
  });

  await fastify.register(moderationRoutes, {
    prefix: '/moderation',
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
    assignRoleUseCase,
    revokeRoleUseCase,
  });
};
