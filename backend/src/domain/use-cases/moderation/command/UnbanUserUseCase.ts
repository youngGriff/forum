import { ForbiddenError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { INotificationService } from '../../../services/INotificationService';

export type UnbanUserInput = {
  requesterId: string;
  userId: string;
};

export class UnbanUserUseCase {
  constructor(
    private readonly banRepository: IBanRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(input: UnbanUserInput): Promise<{ unbanned: boolean }> {
    const requesterRoles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isAdmin(requesterRoles)) {
      throw new ForbiddenError('Admin only');
    }

    const activeBan = await this.banRepository.findActiveByUserId(input.userId);
    if (!activeBan) {
      return { unbanned: false };
    }

    await this.banRepository.revoke(activeBan.id, input.requesterId);
    await this.moderationAuditRepository.create({
      action: 'user_unbanned',
      actorUserId: input.requesterId,
      targetUserId: input.userId,
      metadata: {
        reason: activeBan.reason,
        expiresAt: activeBan.expiresAt?.toISOString() ?? null,
      },
    });
    await this.notificationService.notifyModeration({
      recipientId: input.userId,
      action: 'unbanned',
      reason: activeBan.reason,
      expiresAt: activeBan.expiresAt,
    });
    return { unbanned: true };
  }
}
