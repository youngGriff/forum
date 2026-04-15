import { ForbiddenError, NotFoundError, ValidationError } from '../../../errors';
import { ApplicationError } from '../../../ApplicationError';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type RestorePostInput = {
  requesterId: string;
  postId: string;
};

export class RestorePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: RestorePostInput): Promise<void> {
    const post = await this.postRepository.findByIdIncludingDeleted(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }
    if (!post.deletedAt) {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Post is not deleted');
    }

    const thread = await this.threadRepository.findByIdIncludingDeleted(post.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }
    if (thread.deletedAt) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'Restore the thread before restoring this post',
      );
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isModeratorOf(roles, thread.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }

    await this.postRepository.restore(post.id);
    await this.moderationAuditRepository.create({
      action: 'post_restored',
      actorUserId: input.requesterId,
      targetUserId: post.authorId,
      categoryId: thread.categoryId,
      threadId: thread.id,
      postId: post.id,
    });
  }
}
