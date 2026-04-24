import { NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { IUnitOfWork } from '../../../IUnitOfWork';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { PostWithAuthor } from '../../../types/PostWithAuthor';
import { INotificationService } from '../../../services/INotificationService';
import { IRealtimeService } from '../../../services/IRealtimeService';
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

export type CreatePostInput = {
  threadId: string;
  authorId: string;
  content: string;
};

export class CreatePostUseCase {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
    private readonly notificationService: INotificationService,
    private readonly realtimeService: IRealtimeService,
  ) {}

  async execute(input: CreatePostInput): Promise<PostWithAuthor> {
    await this.banRepository.assertCanWrite(input.authorId);

    const { post, threadTitle, categoryId } = await this.uow.run(async (tx) => {
      const thread = await tx.threadRepository.findById(input.threadId);
      if (!thread) {
        throw new NotFoundError('Thread not found');
      }
      if (thread.isLocked) {
        throw new ValidationError(ApplicationError.THREAD_LOCKED, 'Thread is locked');
      }

      const created = await tx.postRepository.create({
        content: input.content,
        threadId: input.threadId,
        authorId: input.authorId,
        quoteIds: [],
        deletedAt: null,
        deletedBy: null,
        deleteReason: null,
      });

      // Auto-subscribe author to the thread (idempotent).
      await tx.threadSubscriptionRepository.subscribe(input.authorId, input.threadId);

      // Bump thread activity for listing order.
      await tx.threadRepository.update(thread);

      return { post: created, threadTitle: thread.title, categoryId: thread.categoryId };
    });

    const [author] = await this.userRepository.findPublicByIds([input.authorId]);
    if (!author) {
      throw new NotFoundError('Author not found');
    }

    const postWithAuthor: PostWithAuthor = {
      ...post,
      author,
    };

    const postWithMeta: PostWithMeta = {
      ...postWithAuthor,
      quotes: [],
      reactions: emptyReactionSummary(),
      isSaved: false,
    };

    await this.notificationService.notifyThreadSubscribers(
      'new_post',
      {
        threadId: input.threadId,
        categoryId,
        threadTitle,
        post: postWithMeta,
      },
    );
    await this.realtimeService.send({
      type: 'post.created',
      payload: {
        threadId: input.threadId,
        post: postWithMeta,
      },
    });

    const mentionedUsers = await this.userRepository.findPublicByUsernames(
      extractMentionUsernames(input.content),
    );
    const mentionDtos = mentionedUsers
      .filter((user) => user.id !== input.authorId)
      .map((user) => ({
        recipientId: user.id,
        mentionedById: input.authorId,
        mentionedByUsername: author.username,
        postId: post.id,
        threadId: input.threadId,
        categoryId,
        threadTitle,
      }));

    await this.notificationService.notifyMentions(mentionDtos);

    return postWithAuthor;
  }
}
