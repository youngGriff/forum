import { ForbiddenError, NotFoundError } from '../errors';
import { Thread } from '../entities/Thread';
import { IBanRepository } from '../repositories/IBanRepository';
import { IThreadRepository } from '../repositories/IThreadRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

export type UnpinThreadInput = {
  requesterId: string;
  threadId: string;
};

export class UnpinThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: UnpinThreadInput): Promise<Thread> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const thread = await this.threadRepository.findById(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.canPinThread(roles, thread.categoryId)) {
      throw new ForbiddenError('Not allowed to unpin this thread');
    }

    if (!thread.isPinned) return thread;

    const updated: Thread = { ...thread, isPinned: false };
    await this.threadRepository.update(updated);
    return updated;
  }
}

