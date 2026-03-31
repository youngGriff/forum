import { Infrastructure } from './createInfrastructure';
import { GetCategoriesUseCase } from '../domain/use-cases/GetCategoriesUseCase';
import { GetCategoryThreadsUseCase } from '../domain/use-cases/GetCategoryThreadsUseCase';
import { CreateThreadUseCase } from '../domain/use-cases/CreateThreadUseCase';
import { GetThreadUseCase } from '../domain/use-cases/GetThreadUseCase';
import { CreateCategoryUseCase } from '../domain/use-cases/CreateCategoryUseCase';
import { UpdateCategoryUseCase } from '../domain/use-cases/UpdateCategoryUseCase';
import { CreatePostUseCase } from '../domain/use-cases/CreatePostUseCase';
import { DeletePostUseCase } from '../domain/use-cases/DeletePostUseCase';
import { DeleteThreadUseCase } from '../domain/use-cases/DeleteThreadUseCase';
import { ReportPostUseCase } from '../domain/use-cases/ReportPostUseCase';
import { UpdatePostUseCase } from '../domain/use-cases/UpdatePostUseCase';
import { ReactToPostUseCase } from '../domain/use-cases/ReactToPostUseCase';
import { RemoveReactionUseCase } from '../domain/use-cases/RemoveReactionUseCase';
import { SubscribeToThreadUseCase } from '../domain/use-cases/SubscribeToThreadUseCase';
import { UnsubscribeFromThreadUseCase } from '../domain/use-cases/UnsubscribeFromThreadUseCase';
import { SearchThreadsUseCase } from '../domain/use-cases/SearchThreadsUseCase';
import { SearchPostsUseCase } from '../domain/use-cases/SearchPostsUseCase';
import { SavePostUseCase } from '../domain/use-cases/SavePostUseCase';
import { UnsavePostUseCase } from '../domain/use-cases/UnsavePostUseCase';

export const createForumUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      categoryRepository,
      threadRepository,
      threadSubscriptionRepository,
      savedPostRepository,
      postRepository,
      reactionRepository,
      userRepository,
      userRoleRepository,
      banRepository,
      reportRepository,
      moderationAuditRepository,
    },
    services: { permissionService, notificationService },
    uow,
  } = infra;

  const getCategoriesUseCase = new GetCategoriesUseCase(categoryRepository);
  const getCategoryThreadsUseCase = new GetCategoryThreadsUseCase(
    categoryRepository,
    threadRepository,
    userRepository,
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
  const createThreadUseCase = new CreateThreadUseCase(uow, userRepository, banRepository);
  const getThreadUseCase = new GetThreadUseCase(
    threadRepository,
    postRepository,
    categoryRepository,
    userRepository,
    reactionRepository,
    threadSubscriptionRepository,
    savedPostRepository,
  );
  const createCategoryUseCase = new CreateCategoryUseCase(categoryRepository, userRoleRepository);
  const updateCategoryUseCase = new UpdateCategoryUseCase(categoryRepository, userRoleRepository);

  const createPostUseCase = new CreatePostUseCase(
    uow,
    userRepository,
    banRepository,
    notificationService,
  );
  const updatePostUseCase = new UpdatePostUseCase(postRepository, userRepository, banRepository);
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

  return {
    getCategoriesUseCase,
    getCategoryThreadsUseCase,
    searchThreadsUseCase,
    searchPostsUseCase,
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
  };
};

export type ForumUseCases = ReturnType<typeof createForumUseCases>;
