import { ForbiddenError, NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { INotificationService } from '../../../services/INotificationService';
import { IRealtimeService } from '../../../services/IRealtimeService';
import { PostWithAuthor } from '../../../types/PostWithAuthor';
import { ReactionSummary } from '../../../types/ReactionSummary';
import { ReactionType } from '../../../entities/Reaction';
import { PostWithMeta } from '../../../types/PostWithMeta';
import { extractMentionUsernames } from '../../../utils/extractMentionUsernames';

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

export type UpdatePostInput = {
  requesterId: string;
  postId: string;
  content: string;
  quoteIds?: string[];
};

export class UpdatePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
    private readonly notificationService: INotificationService,
    private readonly realtimeService: IRealtimeService,
  ) {}

  async execute(input: UpdatePostInput): Promise<PostWithAuthor> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const quoteIds = Array.from(new Set(input.quoteIds ?? []));
    if (quoteIds.length > 5) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'You can quote at most 5 posts',
      );
    }

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    if (post.authorId !== input.requesterId) {
      throw new ForbiddenError('Not allowed to edit this post');
    }

    const quotedPosts = await this.postRepository.findByIds(quoteIds);
    if (quotedPosts.length !== quoteIds.length) {
      throw new ValidationError(
        ApplicationError.QUOTED_POST_NOT_IN_THREAD,
        'Quoted posts must belong to this thread',
      );
    }
    if (quotedPosts.some((quotedPost) => quotedPost.threadId !== post.threadId)) {
      throw new ValidationError(
        ApplicationError.QUOTED_POST_NOT_IN_THREAD,
        'Quoted posts must belong to this thread',
      );
    }

    const updated = {
      ...post,
      content: input.content,
      quoteIds,
    };

    await this.postRepository.update(updated);

    const thread = await this.threadRepository.findById(post.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const [author] = await this.userRepository.findPublicByIds([post.authorId]);
    if (!author) {
      throw new NotFoundError('Author not found');
    }

    const previousMentions = new Set(extractMentionUsernames(post.content));
    const nextMentions = extractMentionUsernames(input.content).filter(
      (username) => !previousMentions.has(username),
    );
    const mentionedUsers = await this.userRepository.findPublicByUsernames(nextMentions);

    await this.notificationService.notifyMentions(
      mentionedUsers
        .filter((user) => user.id !== input.requesterId)
        .map((user) => ({
          recipientId: user.id,
          mentionedById: input.requesterId,
          mentionedByUsername: author.username,
          postId: post.id,
          threadId: post.threadId,
          categoryId: thread.categoryId,
          threadTitle: thread.title,
        })),
    );

    const previousQuoteAuthorIds = new Set(
      (await this.postRepository.findByIds(post.quoteIds))
        .filter((quotedPost) => quotedPost.authorId !== input.requesterId)
        .map((quotedPost) => quotedPost.authorId),
    );
    const nextQuoteTargets = new Map<string, { postId: string }>();
    quotedPosts.forEach((quotedPost) => {
      if (
        quotedPost.authorId === input.requesterId ||
        previousQuoteAuthorIds.has(quotedPost.authorId) ||
        nextQuoteTargets.has(quotedPost.authorId)
      ) {
        return;
      }

      nextQuoteTargets.set(quotedPost.authorId, { postId: quotedPost.id });
    });

    for (const [recipientId, value] of nextQuoteTargets.entries()) {
      await this.notificationService.notifyQuote({
        recipientId,
        quotedById: input.requesterId,
        quotedByUsername: author.username,
        postId: value.postId,
        threadId: post.threadId,
        categoryId: thread.categoryId,
        threadTitle: thread.title,
      });
    }

    const postWithMeta: PostWithMeta = {
      ...updated,
      author,
      quotes: [],
      reactions: emptyReactionSummary(),
      isSaved: false,
    };

    await this.realtimeService.send({
      type: 'post.updated',
      payload: {
        threadId: post.threadId,
        post: postWithMeta,
      },
    });

    return {
      ...updated,
      author,
    };
  }
}
