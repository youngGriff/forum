import { ForbiddenError, NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { INotificationService } from '../../../services/INotificationService';
import { IRealtimeService } from '../../../services/IRealtimeService';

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
    private readonly moderationAuditRepository: IModerationAuditRepository,
    private readonly notificationService: INotificationService,
    private readonly realtimeService: IRealtimeService,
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

    const isModerationDelete = post.authorId !== input.requesterId;
    if (isModerationDelete) {
      const roles = await this.userRoleRepository.findByUserId(input.requesterId);
      const canModerate = this.permissionService.canDeletePost(roles, post, thread.categoryId);
      if (!canModerate) {
        throw new ForbiddenError('Not allowed to delete this post');
      }
    }

    await this.postRepository.softDelete(input.postId, input.requesterId, input.reason ?? null);

    if (isModerationDelete) {
      await this.moderationAuditRepository.create({
        action: 'post_deleted',
        actorUserId: input.requesterId,
        targetUserId: post.authorId,
        categoryId: thread.categoryId,
        threadId: thread.id,
        postId: post.id,
        metadata: {
          reason: input.reason ?? null,
        },
      });
      await this.notificationService.notifyModeration({
        recipientId: post.authorId,
        action: 'post_deleted',
        reason: input.reason ?? 'Post removed by moderator',
        threadId: thread.id,
        postId: post.id,
        threadTitle: thread.title,
      });
    }

    await this.realtimeService.send({
      type: 'post.deleted',
      payload: {
        threadId: thread.id,
        postId: post.id,
        deletedBy: input.requesterId,
        reason: input.reason ?? null,
      },
    });
  }
}
