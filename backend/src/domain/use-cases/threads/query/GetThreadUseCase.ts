import { NotFoundError } from '../../../errors';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { Pagination } from '../../../types/Pagination';
import { PostWithMeta } from '../../../types/PostWithMeta';
import { ThreadPage } from '../../../types/ThreadPage';
import { IReactionRepository } from '../../../repositories/IReactionRepository';
import { ReactionSummary } from '../../../types/ReactionSummary';
import { ReactionType } from '../../../entities/Reaction';
import { IThreadSubscriptionRepository } from '../../../repositories/IThreadSubscriptionRepository';
import { ISavedPostRepository } from '../../../repositories/ISavedPostRepository';

const emptyReactionSummary = (): ReactionSummary => ({
  counts: {
    [ReactionType.LIKE]: 0,
    [ReactionType.HEART]: 0,
    [ReactionType.FIRE]: 0,
    [ReactionType.THINKING]: 0,
    [ReactionType.LAUGH]: 0,
  },
  userReaction: null,
});

export class GetThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly postRepository: IPostRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly userRepository: IUserRepository,
    private readonly reactionRepository: IReactionRepository,
    private readonly threadSubscriptionRepository: IThreadSubscriptionRepository,
    private readonly savedPostRepository: ISavedPostRepository,
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(
    threadId: string,
    pagination: Pagination,
    requesterId?: string | null,
  ): Promise<ThreadPage> {
    const thread = await this.threadRepository.findById(threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const category = await this.categoryRepository.findById(thread.categoryId);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    await this.threadRepository.incrementViewCount(thread.id);

    const postsResult = await this.postRepository.findByThread(thread.id, pagination);
    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set([thread.authorId, ...postsResult.items.map((post) => post.authorId)])),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));
    const quoteIds = Array.from(new Set(postsResult.items.flatMap((post) => post.quoteIds)));
    const quotedPosts = await this.postRepository.findByIds(quoteIds);
    const missingQuoteAuthorIds = Array.from(
      new Set(
        quotedPosts
          .map((post) => post.authorId)
          .filter((authorId) => !authorMap.has(authorId)),
      ),
    );
    const missingQuoteAuthors =
      missingQuoteAuthorIds.length > 0
        ? await this.userRepository.findPublicByIds(missingQuoteAuthorIds)
        : [];
    missingQuoteAuthors.forEach((author) => {
      authorMap.set(author.id, author);
    });
    const quotedPostMap = new Map(quotedPosts.map((post) => [post.id, post]));
    const postIds = postsResult.items.map((post) => post.id);
    const reactionMap = await this.reactionRepository.getSummaryMany(
      postIds,
      requesterId ?? undefined,
    );
    const savedPostIds = requesterId
      ? await this.savedPostRepository.findSavedPostIds(requesterId, postIds)
      : [];
    const savedPostIdSet = new Set(savedPostIds);
    const isSubscribed = requesterId
      ? await this.threadSubscriptionRepository.isSubscribed(requesterId, thread.id)
      : false;
    const isMuted = requesterId
      ? await this.notificationPreferencesRepository.isThreadMuted(requesterId, thread.id)
      : false;

    const threadAuthor = authorMap.get(thread.authorId);
    if (!threadAuthor) {
      throw new NotFoundError('Author not found');
    }

    const postItems = postsResult.items
      .map((post): PostWithMeta | null => {
        const author = authorMap.get(post.authorId);
        if (!author) {
          return null;
        }

        const quotes = post.quoteIds
          .map((quoteId) => {
            const quotedPost = quotedPostMap.get(quoteId);
            if (!quotedPost) {
              return null;
            }

            const quotedAuthor = authorMap.get(quotedPost.authorId);
            if (!quotedAuthor) {
              return null;
            }

            return {
              id: quotedPost.id,
              authorId: quotedPost.authorId,
              authorUsername: quotedAuthor.username,
              content: quotedPost.content,
            };
          })
          .filter((quote): quote is NonNullable<typeof quote> => quote !== null);

        return {
          ...post,
          author,
          quotes,
          reactions: reactionMap.get(post.id) ?? emptyReactionSummary(),
          isSaved: savedPostIdSet.has(post.id),
        };
      })
      .filter((post): post is PostWithMeta => post !== null);

    return {
      thread: {
        ...thread,
        viewCount: thread.viewCount + 1,
        author: threadAuthor,
        isSubscribed,
        isMuted,
      },
      category,
      posts: postItems,
      pagination: {
        ...pagination,
        total: postsResult.pagination.totalLength,
      },
    };
  }
}
