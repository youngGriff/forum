import { ForbiddenError, NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IReactionRepository } from '../../../repositories/IReactionRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { ReactionType } from '../../../entities/Reaction';
import { ReactionSummary } from '../../../types/ReactionSummary';
import { INotificationService } from '../../../services/INotificationService';

export type ReactToPostInput = {
  requesterId: string;
  postId: string;
  type: ReactionType;
};

export class ReactToPostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
    private readonly reactionRepository: IReactionRepository,
    private readonly notificationService: INotificationService,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: ReactToPostInput): Promise<ReactionSummary> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }
    const thread = await this.threadRepository.findById(post.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    if (post.authorId === input.requesterId) {
      throw new ForbiddenError('Cannot react to own post');
    }

    const existing = await this.reactionRepository.findByPostAndUser(
      input.postId,
      input.requesterId,
    );

    await this.reactionRepository.upsert(input.postId, input.requesterId, input.type);

    if (!existing) {
      const [reactor] = await this.userRepository.findPublicByIds([input.requesterId]);
      if (!reactor) {
        throw new NotFoundError('User not found');
      }

      await this.notificationService.notifyReaction({
        recipientId: post.authorId,
        reactorId: input.requesterId,
        reactorUsername: reactor.username,
        postId: post.id,
        threadId: post.threadId,
        categoryId: thread.categoryId,
        threadTitle: thread.title,
        type: input.type,
      });
    }

    return this.reactionRepository.getSummary(input.postId, input.requesterId);
  }
}
