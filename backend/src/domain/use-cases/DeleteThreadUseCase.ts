import { ForbiddenError, NotFoundError } from '../errors';
import { IBanRepository } from '../repositories/IBanRepository';
import { IThreadRepository } from '../repositories/IThreadRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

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
  ) {}

  async execute(input: DeleteThreadInput): Promise<void> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const thread = await this.threadRepository.findById(input.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    if (thread.authorId !== input.requesterId) {
      const roles = await this.userRoleRepository.findByUserId(input.requesterId);
      const canModerate = this.permissionService.isModeratorOf(roles, thread.categoryId);
      if (!canModerate) {
        throw new ForbiddenError('Not allowed to delete this thread');
      }
    }

    await this.threadRepository.softDelete(input.threadId, input.requesterId);
  }
}

