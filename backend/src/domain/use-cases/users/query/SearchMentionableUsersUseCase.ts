import { PublicUser } from '../../../entities/User';
import { IUserRepository } from '../../../repositories/IUserRepository';

export class SearchMentionableUsersUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(query: string, limit = 5): Promise<PublicUser[]> {
    const normalizedQuery = query.trim();

    if (normalizedQuery.length < 2) {
      return [];
    }

    return this.userRepository.searchPublicByUsernamePrefix(normalizedQuery, limit);
  }
}
