import { ForbiddenError } from '../../../errors';
import { Ban } from '../../../entities/Ban';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export class GetUserBansUseCase {
  constructor(
    private readonly banRepository: IBanRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(requesterId: string, userId: string): Promise<Ban[]> {
    const requesterRoles = await this.userRoleRepository.findByUserId(requesterId);
    if (!this.permissionService.isAdmin(requesterRoles)) {
      throw new ForbiddenError('Admin only');
    }

    return this.banRepository.findByUserId(userId);
  }
}
