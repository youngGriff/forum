import { ForbiddenError, NotFoundError } from '../errors';
import { IBanRepository } from '../repositories/IBanRepository';
import { IPostRepository } from '../repositories/IPostRepository';
import { IThreadRepository } from '../repositories/IThreadRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

export type DeletePostInput = {
  requesterId: string;
  postId: string;
  reason?: string | null;
};

export class DeletePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: DeletePostInput): Promise<void> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const thread = await this.threadRepository.findById(post.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    if (post.authorId !== input.requesterId) {
      const roles = await this.userRoleRepository.findByUserId(input.requesterId);
      const canModerate = this.permissionService.canDeletePost(roles, post, thread.categoryId);
      if (!canModerate) {
        throw new ForbiddenError('Not allowed to delete this post');
      }
    }

    await this.postRepository.softDelete(input.postId, input.requesterId, input.reason ?? null);
  }
}

