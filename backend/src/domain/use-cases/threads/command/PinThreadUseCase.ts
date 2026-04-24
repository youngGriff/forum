import { ForbiddenError, NotFoundError } from '../../../errors';
import { Thread } from '../../../entities/Thread';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { IRealtimeService } from '../../../services/IRealtimeService';

export type PinThreadInput = {
  requesterId: string;
  threadId: string;
};

export class PinThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly realtimeService: IRealtimeService,
  ) {}

  async execute(input: PinThreadInput): Promise<Thread> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const thread = await this.threadRepository.findById(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.canPinThread(roles, thread.categoryId)) {
      throw new ForbiddenError('Not allowed to pin this thread');
    }

    if (thread.isPinned) return thread;

    const updated: Thread = { ...thread, isPinned: true };
    await this.threadRepository.update(updated);
    await this.moderationAuditRepository.create({
      action: 'thread_pinned',
      actorUserId: input.requesterId,
      categoryId: thread.categoryId,
      threadId: thread.id,
    });
    await this.realtimeService.send({
      type: 'thread.pinned',
      payload: {
        threadId: updated.id,
      },
    });
    return updated;
  }
}
