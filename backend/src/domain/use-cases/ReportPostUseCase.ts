import { NotFoundError } from '../errors';
import { IBanRepository } from '../repositories/IBanRepository';
import { IPostRepository } from '../repositories/IPostRepository';
import { IReportRepository } from '../repositories/IReportRepository';
import { Report } from '../entities/Report';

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
  ) {}

  async execute(input: ReportPostInput): Promise<Report> {
    await this.banRepository.assertCanWrite(input.requesterId);

    const post = await this.postRepository.findById(input.postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    return this.reportRepository.create({
      reporterId: input.requesterId,
      postId: input.postId,
      reason: input.reason,
    });
  }
}

