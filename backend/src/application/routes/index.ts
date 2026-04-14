import { FastifyPluginAsync } from 'fastify';
import { authRoutes, AuthRoutesOptions } from './auth.routes.js';
import { accountRoutes, AccountRoutesOptions } from './account.routes.js';
import { forumRoutes, ForumRoutesOptions } from './forum.routes.js';
import { moderationRoutes, ModerationRoutesOptions } from './moderation.routes';
import { notificationsRoutes, NotificationsRoutesOptions } from './notifications.routes';
import { LoginUserUseCase } from '../../domain/use-cases/auth/LoginUserUseCase';
import { LogoutUserUseCase } from '../../domain/use-cases/auth/LogoutUserUseCase';
import { RefreshSessionUseCase } from '../../domain/use-cases/auth/RefreshSessionUseCase';
import { RegisterUserUseCase } from '../../domain/use-cases/auth/RegisterUserUseCase';
import { VerifyEmailUseCase } from '../../domain/use-cases/auth/VerifyEmailUseCase';
import { ResendVerificationEmailUseCase } from '../../domain/use-cases/auth/ResendVerificationEmailUseCase';
import { RequestPasswordResetUseCase } from '../../domain/use-cases/auth/RequestPasswordResetUseCase';
import { ResetPasswordUseCase } from '../../domain/use-cases/auth/ResetPasswordUseCase';
import { GetCategoriesUseCase } from '../../domain/use-cases/categories/GetCategoriesUseCase';
import { GetForumHomeUseCase } from '../../domain/use-cases/home/GetForumHomeUseCase.js';
import { GetCategoryThreadsUseCase } from '../../domain/use-cases/categories/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from '../../domain/use-cases/threads/CreateThreadUseCase';
import { GetThreadUseCase } from '../../domain/use-cases/threads/GetThreadUseCase';
import { CreateCategoryUseCase } from '../../domain/use-cases/categories/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from '../../domain/use-cases/categories/UpdateCategoryUseCase';
import { CreatePostUseCase } from '../../domain/use-cases/posts/CreatePostUseCase';
import { UpdatePostUseCase } from '../../domain/use-cases/posts/UpdatePostUseCase';
import { ReactToPostUseCase } from '../../domain/use-cases/reactions/ReactToPostUseCase';
import { RemoveReactionUseCase } from '../../domain/use-cases/reactions/RemoveReactionUseCase';
import { DeletePostUseCase } from '../../domain/use-cases/posts/DeletePostUseCase';
import { DeleteThreadUseCase } from '../../domain/use-cases/threads/DeleteThreadUseCase';
import { ReportPostUseCase } from '../../domain/use-cases/reports/ReportPostUseCase';
import { SubscribeToThreadUseCase } from '../../domain/use-cases/threads/SubscribeToThreadUseCase';
import { UnsubscribeFromThreadUseCase } from '../../domain/use-cases/threads/UnsubscribeFromThreadUseCase';
import { SearchThreadsUseCase } from '../../domain/use-cases/threads/SearchThreadsUseCase';
import { SearchPostsUseCase } from '../../domain/use-cases/posts/SearchPostsUseCase';
import { SavePostUseCase } from '../../domain/use-cases/posts/SavePostUseCase';
import { UnsavePostUseCase } from '../../domain/use-cases/posts/UnsavePostUseCase';
import { UploadPostImageUseCase } from '../../domain/use-cases/posts/UploadPostImageUseCase.js';
import { GetPublicUserProfileUseCase } from '../../domain/use-cases/users/GetPublicUserProfileUseCase';
import { GetPublicUserActivityUseCase } from '../../domain/use-cases/users/GetPublicUserActivityUseCase.js';
import { SearchMentionableUsersUseCase } from '../../domain/use-cases/users/SearchMentionableUsersUseCase';
import { GetReportsUseCase } from '../../domain/use-cases/reports/GetReportsUseCase';
import { ResolveReportUseCase } from '../../domain/use-cases/reports/ResolveReportUseCase';
import { DismissReportUseCase } from '../../domain/use-cases/reports/DismissReportUseCase';
import { BanUserUseCase } from '../../domain/use-cases/moderation/BanUserUseCase';
import { UnbanUserUseCase } from '../../domain/use-cases/moderation/UnbanUserUseCase';
import { GetUserBansUseCase } from '../../domain/use-cases/moderation/GetUserBansUseCase';
import { LockThreadUseCase } from '../../domain/use-cases/threads/LockThreadUseCase';
import { UnlockThreadUseCase } from '../../domain/use-cases/threads/UnlockThreadUseCase';
import { PinThreadUseCase } from '../../domain/use-cases/threads/PinThreadUseCase';
import { UnpinThreadUseCase } from '../../domain/use-cases/threads/UnpinThreadUseCase';
import { GetReportDetailsUseCase } from '../../domain/use-cases/reports/GetReportDetailsUseCase';
import { AddReportNoteUseCase } from '../../domain/use-cases/reports/AddReportNoteUseCase.js';
import { AssignRoleUseCase } from '../../domain/use-cases/roles/AssignRoleUseCase';
import { RevokeRoleUseCase } from '../../domain/use-cases/roles/RevokeRoleUseCase';
import { GetModerationAuditLogsUseCase } from '../../domain/use-cases/moderation/GetModerationAuditLogsUseCase';
import { RestoreThreadUseCase } from '../../domain/use-cases/threads/RestoreThreadUseCase.js';
import { RestorePostUseCase } from '../../domain/use-cases/posts/RestorePostUseCase.js';
import { GetNotificationsUseCase } from '../../domain/use-cases/notifications/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../../domain/use-cases/notifications/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../../domain/use-cases/notifications/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../../domain/use-cases/notifications/MarkNotificationReadUseCase';
import { GetNotificationPreferencesUseCase } from '../../domain/use-cases/notifications/GetNotificationPreferencesUseCase';
import { UpdateNotificationPreferencesUseCase } from '../../domain/use-cases/notifications/UpdateNotificationPreferencesUseCase';
import { MarkNotificationTypeReadUseCase } from '../../domain/use-cases/notifications/MarkNotificationTypeReadUseCase';
import { MuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications/MuteThreadNotificationsUseCase';
import { UnmuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications/UnmuteThreadNotificationsUseCase';
import { MuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications/MuteCategoryNotificationsUseCase';
import { UnmuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications/UnmuteCategoryNotificationsUseCase';
import { GetCurrentUserUseCase } from '../../domain/use-cases/auth/GetCurrentUserUseCase';
import { GetAccountProfileUseCase } from '../../domain/use-cases/account/GetAccountProfileUseCase.js';
import { GetAccountSavedPostsUseCase } from '../../domain/use-cases/account/GetAccountSavedPostsUseCase.js';
import { GetAccountSubscriptionsUseCase } from '../../domain/use-cases/account/GetAccountSubscriptionsUseCase.js';
import { UpdateAccountProfileUseCase } from '../../domain/use-cases/account/UpdateAccountProfileUseCase.js';
import { ChangePasswordUseCase } from '../../domain/use-cases/account/ChangePasswordUseCase.js';
import { UploadAvatarUseCase } from '../../domain/use-cases/account/UploadAvatarUseCase.js';

export type ApiRoutesOptions = {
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
  getAccountSavedPostsUseCase: GetAccountSavedPostsUseCase;
  getAccountSubscriptionsUseCase: GetAccountSubscriptionsUseCase;
  updateAccountProfileUseCase: UpdateAccountProfileUseCase;
  changePasswordUseCase: ChangePasswordUseCase;
  getCategoriesUseCase: GetCategoriesUseCase;
  getForumHomeUseCase: GetForumHomeUseCase;
  getCategoryThreadsUseCase: GetCategoryThreadsUseCase;
  searchThreadsUseCase: SearchThreadsUseCase;
  searchPostsUseCase: SearchPostsUseCase;
  getPublicUserProfileUseCase: GetPublicUserProfileUseCase;
  getPublicUserActivityUseCase: GetPublicUserActivityUseCase;
  searchMentionableUsersUseCase: SearchMentionableUsersUseCase;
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
  savePostUseCase: SavePostUseCase;
  unsavePostUseCase: UnsavePostUseCase;
  uploadPostImageUseCase: UploadPostImageUseCase;
  getReportsUseCase: GetReportsUseCase;
  getReportDetailsUseCase: GetReportDetailsUseCase;
  resolveReportUseCase: ResolveReportUseCase;
  dismissReportUseCase: DismissReportUseCase;
  addReportNoteUseCase: AddReportNoteUseCase;
  banUserUseCase: BanUserUseCase;
  unbanUserUseCase: UnbanUserUseCase;
  getUserBansUseCase: GetUserBansUseCase;
  lockThreadUseCase: LockThreadUseCase;
  unlockThreadUseCase: UnlockThreadUseCase;
  pinThreadUseCase: PinThreadUseCase;
  unpinThreadUseCase: UnpinThreadUseCase;
  restoreThreadUseCase: RestoreThreadUseCase;
  restorePostUseCase: RestorePostUseCase;
  assignRoleUseCase: AssignRoleUseCase;
  revokeRoleUseCase: RevokeRoleUseCase;
  getModerationAuditLogsUseCase: GetModerationAuditLogsUseCase;
  getNotificationsUseCase: GetNotificationsUseCase;
  getUnreadNotificationCountUseCase: GetUnreadNotificationCountUseCase;
  markAllNotificationsReadUseCase: MarkAllNotificationsReadUseCase;
  markNotificationReadUseCase: MarkNotificationReadUseCase;
  getNotificationPreferencesUseCase: GetNotificationPreferencesUseCase;
  updateNotificationPreferencesUseCase: UpdateNotificationPreferencesUseCase;
  markNotificationTypeReadUseCase: MarkNotificationTypeReadUseCase;
  muteThreadNotificationsUseCase: MuteThreadNotificationsUseCase;
  unmuteThreadNotificationsUseCase: UnmuteThreadNotificationsUseCase;
  muteCategoryNotificationsUseCase: MuteCategoryNotificationsUseCase;
  unmuteCategoryNotificationsUseCase: UnmuteCategoryNotificationsUseCase;
  uploadAvatarUseCase: UploadAvatarUseCase;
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
    getAccountSavedPostsUseCase,
    getAccountSubscriptionsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
    getCategoriesUseCase,
    getForumHomeUseCase,
    getCategoryThreadsUseCase,
    searchThreadsUseCase,
    searchPostsUseCase,
    getPublicUserProfileUseCase,
    getPublicUserActivityUseCase,
    searchMentionableUsersUseCase,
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
    savePostUseCase,
    unsavePostUseCase,
    uploadPostImageUseCase,
    getReportsUseCase,
    getReportDetailsUseCase,
    resolveReportUseCase,
    dismissReportUseCase,
    addReportNoteUseCase,
    banUserUseCase,
    unbanUserUseCase,
    getUserBansUseCase,
    lockThreadUseCase,
    unlockThreadUseCase,
    pinThreadUseCase,
    unpinThreadUseCase,
    restoreThreadUseCase,
    restorePostUseCase,
    assignRoleUseCase,
    revokeRoleUseCase,
    getModerationAuditLogsUseCase,
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
    getNotificationPreferencesUseCase,
    updateNotificationPreferencesUseCase,
    markNotificationTypeReadUseCase,
    muteThreadNotificationsUseCase,
    unmuteThreadNotificationsUseCase,
    muteCategoryNotificationsUseCase,
    unmuteCategoryNotificationsUseCase,
    uploadAvatarUseCase,
  } = options;

  await fastify.register<AuthRoutesOptions>(authRoutes, {
    registerUserUseCase,
    loginUserUseCase,
    refreshSessionUseCase,
    logoutUserUseCase,
    verifyEmailUseCase,
    resendVerificationEmailUseCase,
    requestPasswordResetUseCase,
    resetPasswordUseCase,
    getCurrentUserUseCase,
  });

  await fastify.register<AccountRoutesOptions>(accountRoutes, {
    getAccountProfileUseCase,
    getAccountSavedPostsUseCase,
    getAccountSubscriptionsUseCase,
    updateAccountProfileUseCase,
    changePasswordUseCase,
    uploadAvatarUseCase,
  });

  await fastify.register<ForumRoutesOptions>(forumRoutes, {
    getCategoriesUseCase,
    getForumHomeUseCase,
    getCategoryThreadsUseCase,
    searchThreadsUseCase,
    searchPostsUseCase,
    getPublicUserProfileUseCase,
    getPublicUserActivityUseCase,
    searchMentionableUsersUseCase,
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
    savePostUseCase,
    unsavePostUseCase,
    uploadPostImageUseCase,
  });

  await fastify.register<NotificationsRoutesOptions>(notificationsRoutes, {
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
    getNotificationPreferencesUseCase,
    updateNotificationPreferencesUseCase,
    markNotificationTypeReadUseCase,
    muteThreadNotificationsUseCase,
    unmuteThreadNotificationsUseCase,
    muteCategoryNotificationsUseCase,
    unmuteCategoryNotificationsUseCase,
  });

  await fastify.register<ModerationRoutesOptions>(moderationRoutes, {
    prefix: '/moderation',
    getReportsUseCase,
    getReportDetailsUseCase,
    resolveReportUseCase,
    dismissReportUseCase,
    addReportNoteUseCase,
    banUserUseCase,
    unbanUserUseCase,
    getUserBansUseCase,
    lockThreadUseCase,
    unlockThreadUseCase,
    pinThreadUseCase,
    unpinThreadUseCase,
    restoreThreadUseCase,
    restorePostUseCase,
    assignRoleUseCase,
    revokeRoleUseCase,
    getModerationAuditLogsUseCase,
  });
};
