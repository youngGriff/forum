import { NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IReactionRepository } from '../../../repositories/IReactionRepository';
import { ReactionSummary } from '../../../types/ReactionSummary';

export type RemoveReactionInput = {
  requesterId: string;
  postId: string;
};

export class RemoveReactionUseCase {
  constructor(
    private readonly reactionRepository: IReactionRepository,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: RemoveReactionInput): Promise<ReactionSummary> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const existing = await this.reactionRepository.findByPostAndUser(
      input.postId,
      input.requesterId,
    );
    if (!existing) {
      throw new NotFoundError('Reaction not found');
    }

    await this.reactionRepository.delete(input.postId, input.requesterId);
    return this.reactionRepository.getSummary(input.postId, input.requesterId);
  }
}
