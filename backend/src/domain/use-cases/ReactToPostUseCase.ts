import { ForbiddenError, NotFoundError } from '../errors';
import { IBanRepository } from '../repositories/IBanRepository';
import { IPostRepository } from '../repositories/IPostRepository';
import { IReactionRepository } from '../repositories/IReactionRepository';
import { ReactionType } from '../entities/Reaction';
import { ReactionSummary } from '../types/ReactionSummary';
import { INotificationService } from '../services/INotificationService';

export type ReactToPostInput = {
  requesterId: string;
  postId: string;
  type: ReactionType;
};

export class ReactToPostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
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

    if (post.authorId === input.requesterId) {
      throw new ForbiddenError('Cannot react to own post');
    }

    const existing = await this.reactionRepository.findByPostAndUser(
      input.postId,
      input.requesterId,
    );

    await this.reactionRepository.upsert(input.postId, input.requesterId, input.type);

    if (!existing) {
      await this.notificationService.notifyReaction({
        recipientId: post.authorId,
        reactorId: input.requesterId,
        postId: post.id,
        threadId: post.threadId,
        type: input.type,
      });
    }

    return this.reactionRepository.getSummary(input.postId, input.requesterId);
  }
}
