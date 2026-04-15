import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { Role } from '../../../entities/UserRole';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type AssignRoleInput = {
  requesterId: string;
  userId: string;
  role: Role;
  categoryId?: string | null;
};

export class AssignRoleUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: AssignRoleInput) {
    const requesterRoles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.canAssignModerator(requesterRoles)) {
      throw new ForbiddenError('Admin only');
    }

    if (input.role === 'member') {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Member role is implicit');
    }

    if (input.role === 'admin' && input.categoryId) {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Admin role cannot be scoped');
    }
    if (input.role === 'moderator' && !input.categoryId) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'Moderator role requires category',
      );
    }

    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const existing = await this.userRoleRepository.findByUserId(input.userId);
    const already = existing.some(
      (r) =>
        r.role === input.role &&
        (input.role === 'admin' ? r.categoryId === null : r.categoryId === input.categoryId),
    );
    if (already) {
      throw new ConflictError(ApplicationError.CONFLICT, 'Role already assigned');
    }

    const assignedRole = await this.userRoleRepository.assignRole(
      input.userId,
      input.role,
      input.categoryId ?? null,
    );

    await this.moderationAuditRepository.create({
      action: 'role_assigned',
      actorUserId: input.requesterId,
      targetUserId: input.userId,
      categoryId: input.categoryId ?? null,
      metadata: {
        role: input.role,
      },
    });

    return assignedRole;
  }
}
