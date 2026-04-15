import { ForbiddenError, NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { Role } from '../../../entities/UserRole';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type RevokeRoleInput = {
  requesterId: string;
  userId: string;
  role: Role;
  categoryId?: string | null;
};

export class RevokeRoleUseCase {
  constructor(
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: RevokeRoleInput): Promise<void> {
    const requesterRoles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.canAssignModerator(requesterRoles)) {
      throw new ForbiddenError('Admin only');
    }

    if (input.role === 'member') {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Member role is implicit');
    }
    if (input.role === 'moderator' && !input.categoryId) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'Moderator role requires category',
      );
    }

    const existing = await this.userRoleRepository.findByUserId(input.userId);
    const matches = existing.filter((r) => {
      if (r.role !== input.role) return false;
      if (input.role === 'admin') return r.categoryId === null;
      return r.categoryId === input.categoryId;
    });
    if (matches.length === 0) {
      throw new NotFoundError('Role not found');
    }

    await this.userRoleRepository.revokeRole(input.userId, input.role, input.categoryId ?? null);
    await this.moderationAuditRepository.create({
      action: 'role_revoked',
      actorUserId: input.requesterId,
      targetUserId: input.userId,
      categoryId: input.categoryId ?? null,
      metadata: {
        role: input.role,
      },
    });
  }
}
