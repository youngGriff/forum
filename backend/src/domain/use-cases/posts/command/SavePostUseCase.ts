import { NotFoundError } from '../../../errors';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { ISavedPostRepository } from '../../../repositories/ISavedPostRepository';

export class SavePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly savedPostRepository: ISavedPostRepository,
  ) {}

  async execute(requesterId: string, postId: string): Promise<{ saved: true }> {
    const post = await this.postRepository.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    await this.savedPostRepository.save(requesterId, postId);

    return { saved: true };
  }
}
