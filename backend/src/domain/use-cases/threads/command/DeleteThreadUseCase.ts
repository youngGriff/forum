import { ForbiddenError, NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type DeleteThreadInput = {
  requesterId: string;
  threadId: string;
};

export class DeleteThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: DeleteThreadInput): Promise<void> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const thread = await this.threadRepository.findById(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const isModerationDelete = thread.authorId !== input.requesterId;
    if (isModerationDelete) {
      const roles = await this.userRoleRepository.findByUserId(input.requesterId);
      const canModerate = this.permissionService.isModeratorOf(roles, thread.categoryId);
      if (!canModerate) {
        throw new ForbiddenError('Not allowed to delete this thread');
      }
    }

    await this.threadRepository.softDelete(input.threadId, input.requesterId);
    if (isModerationDelete) {
      await this.moderationAuditRepository.create({
        action: 'thread_deleted',
        actorUserId: input.requesterId,
        targetUserId: thread.authorId,
        categoryId: thread.categoryId,
        threadId: thread.id,
      });
    }
  }
}
