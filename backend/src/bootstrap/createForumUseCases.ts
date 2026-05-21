import { Infrastructure } from './createInfrastructure';
import { GetCategoriesUseCase } from '../domain/use-cases/categories';
import { GetForumHomeUseCase } from '../domain/use-cases/home';
import { GetCategoryThreadsUseCase } from '../domain/use-cases/categories';
import { CreateThreadUseCase } from '../domain/use-cases/threads';
import { GetThreadUseCase } from '../domain/use-cases/threads';
import { CreateCategoryUseCase } from '../domain/use-cases/categories';
import { UpdateCategoryUseCase } from '../domain/use-cases/categories';
import { CreatePostUseCase } from '../domain/use-cases/posts';
import { DeletePostUseCase } from '../domain/use-cases/posts';
import { DeleteThreadUseCase } from '../domain/use-cases/threads';
import { ReportPostUseCase } from '../domain/use-cases/reports';
import { UpdatePostUseCase } from '../domain/use-cases/posts';
import { ReactToPostUseCase } from '../domain/use-cases/reactions';
import { RemoveReactionUseCase } from '../domain/use-cases/reactions';
import { SubscribeToThreadUseCase } from '../domain/use-cases/threads';
import { UnsubscribeFromThreadUseCase } from '../domain/use-cases/threads';
import { SearchThreadsUseCase } from '../domain/use-cases/threads';
import { SearchPostsUseCase } from '../domain/use-cases/posts';
import { SavePostUseCase } from '../domain/use-cases/posts';
import { UnsavePostUseCase } from '../domain/use-cases/posts';
import { UploadPostImageUseCase } from '../domain/use-cases/posts';
import { GetPublicUserProfileUseCase } from '../domain/use-cases/users';
import { GetPublicUserActivityUseCase } from '../domain/use-cases/users';
import { SearchMentionableUsersUseCase } from '../domain/use-cases/users';
import { env } from '../infrastructure/config/env';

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
    services: {
      fileStorage,
      fileTransformationService,
      logger,
      permissionService,
      notificationService,
      realtimeService,
    },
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
    realtimeService,
  );
  const updatePostUseCase = new UpdatePostUseCase(
    postRepository,
    threadRepository,
    userRepository,
    banRepository,
    notificationService,
    realtimeService,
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
    realtimeService,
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
    fileTransformationService,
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
