import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';

export class IsAdminUseCase {
  constructor(private readonly userRoleRepository: IUserRoleRepository) {}

  async execute(userId: string): Promise<boolean> {
    const roles = await this.userRoleRepository.findByUserId(userId);
    return roles.some((role) => role.role === 'admin' && role.categoryId === null);
  }
}
