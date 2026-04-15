import { ForbiddenError, NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type RestoreThreadInput = {
  requesterId: string;
  threadId: string;
};

export class RestoreThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: RestoreThreadInput): Promise<void> {
    const thread = await this.threadRepository.findByIdIncludingDeleted(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }
    if (!thread.deletedAt) {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Thread is not deleted');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isModeratorOf(roles, thread.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }

    await this.threadRepository.restore(thread.id);
    await this.moderationAuditRepository.create({
      action: 'thread_restored',
      actorUserId: input.requesterId,
      targetUserId: thread.authorId,
      categoryId: thread.categoryId,
      threadId: thread.id,
    });
  }
}
