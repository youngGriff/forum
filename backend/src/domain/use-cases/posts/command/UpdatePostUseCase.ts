import { ForbiddenError, NotFoundError } from '../../../errors';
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

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    if (post.authorId !== input.requesterId) {
      throw new ForbiddenError('Not allowed to edit this post');
    }

    const updated = {
      ...post,
      content: input.content,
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
