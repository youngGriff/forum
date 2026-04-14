import { Infrastructure } from './createInfrastructure';
import { GetCategoriesUseCase } from '../domain/use-cases/categories/GetCategoriesUseCase';
import { GetForumHomeUseCase } from '../domain/use-cases/home/GetForumHomeUseCase';
import { GetCategoryThreadsUseCase } from '../domain/use-cases/categories/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from '../domain/use-cases/threads/CreateThreadUseCase';
import { GetThreadUseCase } from '../domain/use-cases/threads/GetThreadUseCase';
import { CreateCategoryUseCase } from '../domain/use-cases/categories/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from '../domain/use-cases/categories/UpdateCategoryUseCase';
import { CreatePostUseCase } from '../domain/use-cases/posts/CreatePostUseCase';
import { DeletePostUseCase } from '../domain/use-cases/posts/DeletePostUseCase';
import { DeleteThreadUseCase } from '../domain/use-cases/threads/DeleteThreadUseCase';
import { ReportPostUseCase } from '../domain/use-cases/reports/ReportPostUseCase';
import { UpdatePostUseCase } from '../domain/use-cases/posts/UpdatePostUseCase';
import { ReactToPostUseCase } from '../domain/use-cases/reactions/ReactToPostUseCase';
import { RemoveReactionUseCase } from '../domain/use-cases/reactions/RemoveReactionUseCase';
import { SubscribeToThreadUseCase } from '../domain/use-cases/threads/SubscribeToThreadUseCase';
import { UnsubscribeFromThreadUseCase } from '../domain/use-cases/threads/UnsubscribeFromThreadUseCase';
import { SearchThreadsUseCase } from '../domain/use-cases/threads/SearchThreadsUseCase';
import { SearchPostsUseCase } from '../domain/use-cases/posts/SearchPostsUseCase';
import { SavePostUseCase } from '../domain/use-cases/posts/SavePostUseCase';
import { UnsavePostUseCase } from '../domain/use-cases/posts/UnsavePostUseCase';
import { UploadPostImageUseCase } from '../domain/use-cases/posts/UploadPostImageUseCase';
import { GetPublicUserProfileUseCase } from '../domain/use-cases/users/GetPublicUserProfileUseCase';
import { GetPublicUserActivityUseCase } from '../domain/use-cases/users/GetPublicUserActivityUseCase';
import { SearchMentionableUsersUseCase } from '../domain/use-cases/users/SearchMentionableUsersUseCase';
import { env } from '../infrastructure/config/env.js';

export const createForumUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      categoryRepository,
      threadRepository,
      threadSubscriptionRepository,
      savedPostRepository,
      fileRepository,
      postRepository,
      reactionRepository,
      notificationPreferencesRepository,
      userRepository,
      userRoleRepository,
      banRepository,
      reportRepository,
      moderationAuditRepository,
    },
    services: { fileStorage, logger, permissionService, notificationService },
    uow,
  } = infra;

  const getCategoriesUseCase = new GetCategoriesUseCase(categoryRepository);
  const getForumHomeUseCase = new GetForumHomeUseCase(
    categoryRepository,
    threadRepository,
    postRepository,
  );
  const getCategoryThreadsUseCase = new GetCategoryThreadsUseCase(
    categoryRepository,
    threadRepository,
    userRepository,
    notificationPreferencesRepository,
  );
  const searchThreadsUseCase = new SearchThreadsUseCase(
    categoryRepository,
    threadRepository,
    userRepository,
  );
  const searchPostsUseCase = new SearchPostsUseCase(
    categoryRepository,
    postRepository,
    userRepository,
  );
  const getPublicUserProfileUseCase = new GetPublicUserProfileUseCase(
    userRepository,
    userRoleRepository,
    threadRepository,
    postRepository,
    reactionRepository,
  );
  const getPublicUserActivityUseCase = new GetPublicUserActivityUseCase(
    userRepository,
    threadRepository,
    postRepository,
  );
  const searchMentionableUsersUseCase = new SearchMentionableUsersUseCase(userRepository);
  const createThreadUseCase = new CreateThreadUseCase(uow, userRepository, banRepository);
  const getThreadUseCase = new GetThreadUseCase(
    threadRepository,
    postRepository,
    categoryRepository,
    userRepository,
    reactionRepository,
    threadSubscriptionRepository,
    savedPostRepository,
    notificationPreferencesRepository,
  );
  const createCategoryUseCase = new CreateCategoryUseCase(categoryRepository, userRoleRepository);
  const updateCategoryUseCase = new UpdateCategoryUseCase(categoryRepository, userRoleRepository);

  const createPostUseCase = new CreatePostUseCase(
    uow,
    userRepository,
    banRepository,
    notificationService,
  );
  const updatePostUseCase = new UpdatePostUseCase(
    postRepository,
    threadRepository,
    userRepository,
    banRepository,
    notificationService,
  );
  const reactToPostUseCase = new ReactToPostUseCase(
    postRepository,
    threadRepository,
    userRepository,
    reactionRepository,
    notificationService,
    banRepository,
  );
  const removeReactionUseCase = new RemoveReactionUseCase(reactionRepository, banRepository);
  const deletePostUseCase = new DeletePostUseCase(
    postRepository,
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
    notificationService,
  );
  const deleteThreadUseCase = new DeleteThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
  );
  const reportPostUseCase = new ReportPostUseCase(
    postRepository,
    reportRepository,
    banRepository,
    threadRepository,
    userRoleRepository,
    notificationService,
  );
  const subscribeToThreadUseCase = new SubscribeToThreadUseCase(
    threadRepository,
    threadSubscriptionRepository,
  );
  const unsubscribeFromThreadUseCase = new UnsubscribeFromThreadUseCase(
    threadRepository,
    threadSubscriptionRepository,
  );
  const savePostUseCase = new SavePostUseCase(postRepository, savedPostRepository);
  const unsavePostUseCase = new UnsavePostUseCase(postRepository, savedPostRepository);
  const uploadPostImageUseCase = new UploadPostImageUseCase(
    banRepository,
    fileStorage,
    fileRepository,
    env.storage.bucket,
    logger,
  );

  return {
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
  };
};

export type ForumUseCases = ReturnType<typeof createForumUseCases>;
