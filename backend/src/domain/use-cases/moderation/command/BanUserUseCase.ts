import { ForbiddenError, NotFoundError } from '../../../errors';
import { Ban } from '../../../entities/Ban';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { INotificationService } from '../../../services/INotificationService';

export type BanUserInput = {
  requesterId: string;
  userId: string;
  reason: string;
  expiresAt: Date | null;
};

export class BanUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(input: BanUserInput): Promise<Ban> {
    const requesterRoles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isAdmin(requesterRoles)) {
      throw new ForbiddenError('Admin only');
    }

    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const targetRoles = await this.userRoleRepository.findByUserId(input.userId);
    if (this.permissionService.isAdmin(targetRoles)) {
      throw new ForbiddenError('Admins cannot be banned');
    }

    const ban = await this.banRepository.create({
      userId: input.userId,
      bannedBy: input.requesterId,
      reason: input.reason,
      expiresAt: input.expiresAt,
    });

    await this.refreshTokenRepository.revokeAllForUser(input.userId);
    await this.moderationAuditRepository.create({
      action: 'user_banned',
      actorUserId: input.requesterId,
      targetUserId: input.userId,
      metadata: {
        reason: input.reason,
        expiresAt: input.expiresAt?.toISOString() ?? null,
      },
    });
    await this.notificationService.notifyModeration({
      recipientId: input.userId,
      action: 'banned',
      reason: input.reason,
      expiresAt: input.expiresAt,
    });
    return ban;
  }
}
