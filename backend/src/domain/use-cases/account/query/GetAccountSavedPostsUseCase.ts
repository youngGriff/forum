import { ISavedPostRepository } from '../../../repositories/ISavedPostRepository';
import { SavedPost } from '../../../types/SavedPost';

export class GetAccountSavedPostsUseCase {
  constructor(private readonly savedPostRepository: ISavedPostRepository) {}

  async execute(userId: string, limit = 20): Promise<SavedPost[]> {
    return this.savedPostRepository.findSavedPosts(userId, limit);
  }
}
