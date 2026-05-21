import { ForbiddenError } from '../../../errors';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { PublicUser } from '../../../entities/User';
import { ModerationAuditAction } from '../../../entities/ModerationAuditLog';
import { PaginatedResult, Pagination } from '../../../types/Pagination';
import { IPermissionService } from '../../../services/IPermissionService';

export type GetModerationAuditLogsInput = {
  requesterId: string;
  pagination: Pagination;
  action?: ModerationAuditAction;
  categoryId?: string;
  reportId?: string;
  threadId?: string;
  targetUserId?: string;
};

export class GetModerationAuditLogsUseCase {
  constructor(
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly userRepository: IUserRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(input: GetModerationAuditLogsInput): Promise<
    PaginatedResult<{
      actor: PublicUser | null;
      targetUser: PublicUser | null;
      id: string;
      action: ModerationAuditAction;
      actorUserId: string;
      targetUserId: string | null;
      categoryId: string | null;
      threadId: string | null;
      postId: string | null;
      reportId: string | null;
      metadata: Record<string, unknown>;
      createdAt: Date;
      category: { id: string; name: string; slug: string } | null;
      thread: { id: string; title: string } | null;
      report: { id: string } | null;
    }>
  > {
    const requesterRoles = await this.userRoleRepository.findByUserId(input.requesterId);
    const isAdmin = this.permissionService.isAdmin(requesterRoles);
    const moderatorCategoryIds = requesterRoles
      .filter((role) => role.role === 'moderator' && role.categoryId)
      .map((role) => role.categoryId as string);

    if (!isAdmin && moderatorCategoryIds.length === 0) {
      throw new ForbiddenError('Not allowed');
    }

    if (!isAdmin && input.categoryId && !moderatorCategoryIds.includes(input.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }

    const allowedCategoryIds = isAdmin
      ? null
      : input.categoryId
        ? [input.categoryId]
        : moderatorCategoryIds;

    const result = await this.moderationAuditRepository.findMany({
      pagination: input.pagination,
      action: input.action,
      categoryId: isAdmin ? input.categoryId : undefined,
      reportId: input.reportId,
      threadId: input.threadId,
      targetUserId: input.targetUserId,
      allowedCategoryIds,
    });

    const userIds = new Set<string>();
    for (const log of result.items) {
      userIds.add(log.actorUserId);
      if (log.targetUserId) {
        userIds.add(log.targetUserId);
      }
    }

    const users = await this.userRepository.findPublicByIds([...userIds]);
    const userMap = new Map<string, PublicUser>(users.map((user) => [user.id, user]));

    return {
      items: result.items.map((log) => ({
        ...log,
        actor: userMap.get(log.actorUserId) ?? null,
        targetUser: log.targetUserId ? (userMap.get(log.targetUserId) ?? null) : null,
      })),
      pagination: result.pagination,
    };
  }
}
