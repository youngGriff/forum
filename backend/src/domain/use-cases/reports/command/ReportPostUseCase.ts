import { NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IReportRepository } from '../../../repositories/IReportRepository';
import { Report } from '../../../entities/Report';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { INotificationService } from '../../../services/INotificationService';

export type ReportPostInput = {
  requesterId: string;
  postId: string;
  reason: string;
};

export class ReportPostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly reportRepository: IReportRepository,
    private readonly banRepository: IBanRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(input: ReportPostInput): Promise<Report> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const thread = await this.threadRepository.findById(post.threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const report = await this.reportRepository.create({
      reporterId: input.requesterId,
      postId: input.postId,
      reason: input.reason,
    });

    const moderatorIds = await this.userRoleRepository.findModeratorIdsForCategory(
      thread.categoryId,
    );
    await this.notificationService.notifyReportReceived(moderatorIds, {
      reportId: report.id,
      threadId: thread.id,
      postId: post.id,
      threadTitle: thread.title,
    });

    return report;
  }
}
