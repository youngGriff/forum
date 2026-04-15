import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';

export class GetModeratorCategoryIdsUseCase {
  constructor(private readonly userRoleRepository: IUserRoleRepository) {}

  async execute(userId: string): Promise<string[]> {
    const roles = await this.userRoleRepository.findByUserId(userId);
    const ids = roles
      .filter((r) => r.role === 'moderator' && r.categoryId !== null)
      .map((r) => r.categoryId) as string[];

    return Array.from(new Set(ids));
  }
}
