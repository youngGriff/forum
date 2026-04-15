import { ForbiddenError, NotFoundError } from '../../../errors';
import { IReportRepository } from '../../../repositories/IReportRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { PublicUser } from '../../../entities/User';
import { Report } from '../../../entities/Report';
import { ReportNote } from '../../../entities/ReportNote';

export type GetReportDetailsInput = {
  requesterId: string;
  reportId: string;
};

export type ReportDetails = {
  report: Report;
  category: { id: string; name: string; slug: string };
  thread: { id: string; title: string; deletedAt: Date | null; deletedBy: string | null };
  post: {
    id: string;
    authorId: string;
    content: string;
    deletedAt: Date | null;
    deletedBy: string | null;
    deleteReason: string | null;
  };
  notes: (ReportNote & { author: PublicUser | null })[];
  duplicates: {
    id: string;
    reporterId: string;
    status: Report['status'];
    reason: string;
    createdAt: Date;
    reporter: PublicUser | null;
  }[];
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
        [
          details.report.reporterId,
          details.post.authorId,
          details.report.resolvedBy,
          ...details.notes.map((note) => note.authorUserId),
          ...details.duplicates.map((duplicate) => duplicate.reporterId),
        ].filter(Boolean) as string[],
      ),
    );
    const publicUsers = await this.userRepository.findPublicByIds(userIds);
    const byId = new Map(publicUsers.map((u) => [u.id, u]));

    return {
      report: details.report,
      category: details.category,
      thread: details.thread,
      post: details.post,
      notes: details.notes.map((note) => ({
        ...note,
        author: byId.get(note.authorUserId) ?? null,
      })),
      duplicates: details.duplicates.map((duplicate) => ({
        ...duplicate,
        reporter: byId.get(duplicate.reporterId) ?? null,
      })),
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
