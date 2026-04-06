import { ForbiddenError, NotFoundError } from '../../errors';
import { IReportRepository } from '../../repositories/IReportRepository';
import { IUserRoleRepository } from '../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../services/IPermissionService';
import { IUserRepository } from '../../repositories/IUserRepository';
import { PublicUser } from '../../entities/User';
import { Report } from '../../entities/Report';

export type GetReportDetailsInput = {
  requesterId: string;
  reportId: string;
};

export type ReportDetails = {
  report: Report;
  category: { id: string; name: string; slug: string };
  thread: { id: string; title: string };
  post: { id: string; authorId: string; content: string };
  users: {
    reporter: PublicUser | null;
    postAuthor: PublicUser | null;
    resolvedBy: PublicUser | null;
  };
};

export class GetReportDetailsUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRepository: IUserRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(input: GetReportDetailsInput): Promise<ReportDetails> {
    const details = await this.reportRepository.findByIdWithContext(input.reportId);
    if (!details) {
      throw new NotFoundError('Report not found');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isModeratorOf(roles, details.category.id)) {
      throw new ForbiddenError('Not allowed');
    }

    const userIds = Array.from(
      new Set(
        [details.report.reporterId, details.post.authorId, details.report.resolvedBy].filter(
          Boolean,
        ) as string[],
      ),
    );
    const publicUsers = await this.userRepository.findPublicByIds(userIds);
    const byId = new Map(publicUsers.map((u) => [u.id, u]));

    return {
      report: details.report,
      category: details.category,
      thread: details.thread,
      post: details.post,
      users: {
        reporter: byId.get(details.report.reporterId) ?? null,
        postAuthor: byId.get(details.post.authorId) ?? null,
        resolvedBy: details.report.resolvedBy
          ? (byId.get(details.report.resolvedBy) ?? null)
          : null,
      },
    };
  }
}
