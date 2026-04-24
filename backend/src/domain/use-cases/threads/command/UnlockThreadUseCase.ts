import { ForbiddenError, NotFoundError } from '../../../errors';
import { Thread } from '../../../entities/Thread';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { IRealtimeService } from '../../../services/IRealtimeService';

export type UnlockThreadInput = {
  requesterId: string;
  threadId: string;
};

export class UnlockThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly realtimeService: IRealtimeService,
  ) {}

  async execute(input: UnlockThreadInput): Promise<Thread> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const thread = await this.threadRepository.findById(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.canLockThread(roles, thread.categoryId)) {
      throw new ForbiddenError('Not allowed to unlock this thread');
    }

    if (!thread.isLocked) return thread;

    const updated: Thread = { ...thread, isLocked: false };
    await this.threadRepository.update(updated);
    await this.moderationAuditRepository.create({
      action: 'thread_unlocked',
      actorUserId: input.requesterId,
      categoryId: thread.categoryId,
      threadId: thread.id,
    });
    await this.realtimeService.send({
      type: 'thread.unlocked',
      payload: {
        threadId: updated.id,
      },
    });
    return updated;
  }
}
