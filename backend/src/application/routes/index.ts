import { FastifyPluginAsync } from 'fastify';
import { authRoutes, AuthRoutesOptions } from './auth.routes';
import { accountRoutes, AccountRoutesOptions } from './account.routes';
import { forumRoutes, ForumRoutesOptions } from './forum.routes';
import { moderationRoutes, ModerationRoutesOptions } from './moderation.routes';
import { notificationsRoutes, NotificationsRoutesOptions } from './notifications.routes';
import { LoginUserUseCase } from '../../domain/use-cases/auth';
import { LogoutUserUseCase } from '../../domain/use-cases/auth';
import { RefreshSessionUseCase } from '../../domain/use-cases/auth';
import { RegisterUserUseCase } from '../../domain/use-cases/auth';
import { VerifyEmailUseCase } from '../../domain/use-cases/auth';
import { ResendVerificationEmailUseCase } from '../../domain/use-cases/auth';
import { RequestPasswordResetUseCase } from '../../domain/use-cases/auth';
import { ResetPasswordUseCase } from '../../domain/use-cases/auth';
import { GetCategoriesUseCase } from '../../domain/use-cases/categories';
import { GetForumHomeUseCase } from '../../domain/use-cases/home';
import { GetCategoryThreadsUseCase } from '../../domain/use-cases/categories';
import { CreateThreadUseCase } from '../../domain/use-cases/threads';
import { GetThreadUseCase } from '../../domain/use-cases/threads';
import { CreateCategoryUseCase } from '../../domain/use-cases/categories';
import { UpdateCategoryUseCase } from '../../domain/use-cases/categories';
import { CreatePostUseCase } from '../../domain/use-cases/posts';
import { UpdatePostUseCase } from '../../domain/use-cases/posts';
import { ReactToPostUseCase } from '../../domain/use-cases/reactions';
import { RemoveReactionUseCase } from '../../domain/use-cases/reactions';
import { DeletePostUseCase } from '../../domain/use-cases/posts';
import { DeleteThreadUseCase } from '../../domain/use-cases/threads';
import { ReportPostUseCase } from '../../domain/use-cases/reports';
import { SubscribeToThreadUseCase } from '../../domain/use-cases/threads';
import { UnsubscribeFromThreadUseCase } from '../../domain/use-cases/threads';
import { SearchThreadsUseCase } from '../../domain/use-cases/threads';
import { SearchPostsUseCase } from '../../domain/use-cases/posts';
import { SavePostUseCase } from '../../domain/use-cases/posts';
import { UnsavePostUseCase } from '../../domain/use-cases/posts';
import { UploadPostImageUseCase } from '../../domain/use-cases/posts';
import { GetPublicUserProfileUseCase } from '../../domain/use-cases/users';
import { GetPublicUserActivityUseCase } from '../../domain/use-cases/users';
import { SearchMentionableUsersUseCase } from '../../domain/use-cases/users';
import { GetReportsUseCase } from '../../domain/use-cases/reports';
import { ResolveReportUseCase } from '../../domain/use-cases/reports';
import { DismissReportUseCase } from '../../domain/use-cases/reports';
import { BanUserUseCase } from '../../domain/use-cases/moderation';
import { UnbanUserUseCase } from '../../domain/use-cases/moderation';
import { GetUserBansUseCase } from '../../domain/use-cases/moderation';
import { LockThreadUseCase } from '../../domain/use-cases/threads';
import { UnlockThreadUseCase } from '../../domain/use-cases/threads';
import { PinThreadUseCase } from '../../domain/use-cases/threads';
import { UnpinThreadUseCase } from '../../domain/use-cases/threads';
import { GetReportDetailsUseCase } from '../../domain/use-cases/reports';
import { AddReportNoteUseCase } from '../../domain/use-cases/reports';
import { AssignRoleUseCase } from '../../domain/use-cases/roles';
import { RevokeRoleUseCase } from '../../domain/use-cases/roles';
import { GetModerationAuditLogsUseCase } from '../../domain/use-cases/moderation';
import { RestoreThreadUseCase } from '../../domain/use-cases/threads';
import { RestorePostUseCase } from '../../domain/use-cases/posts';
import { GetNotificationsUseCase } from '../../domain/use-cases/notifications';
import { GetUnreadNotificationCountUseCase } from '../../domain/use-cases/notifications';
import { MarkAllNotificationsReadUseCase } from '../../domain/use-cases/notifications';
import { MarkNotificationReadUseCase } from '../../domain/use-cases/notifications';
import { GetNotificationPreferencesUseCase } from '../../domain/use-cases/notifications';
import { UpdateNotificationPreferencesUseCase } from '../../domain/use-cases/notifications';
import { MarkNotificationTypeReadUseCase } from '../../domain/use-cases/notifications';
import { MuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications';
import { UnmuteThreadNotificationsUseCase } from '../../domain/use-cases/notifications';
import { MuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications';
import { UnmuteCategoryNotificationsUseCase } from '../../domain/use-cases/notifications';
import { GetCurrentUserUseCase } from '../../domain/use-cases/auth';
import { GetAccountProfileUseCase } from '../../domain/use-cases/account';
import { GetAccountSavedPostsUseCase } from '../../domain/use-cases/account';
import { GetAccountSubscriptionsUseCase } from '../../domain/use-cases/account';
import { UpdateAccountProfileUseCase } from '../../domain/use-cases/account';
import { ChangePasswordUseCase } from '../../domain/use-cases/account';
import { UploadAvatarUseCase } from '../../domain/use-cases/account';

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
