import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { ApplicationError } from '../ApplicationError';
import { IReportRepository } from '../repositories/IReportRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';
import { INotificationService } from '../services/INotificationService';

export type ResolveReportInput = {
  requesterId: string;
  reportId: string;
  note: string;
};

export class ResolveReportUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(input: ResolveReportInput): Promise<void> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    const reportWithContext = await this.reportRepository.findByIdWithContext(input.reportId);
    if (!reportWithContext) {
      throw new NotFoundError('Report not found');
    }
    if (!this.permissionService.isModeratorOf(roles, reportWithContext.category.id)) {
      throw new ForbiddenError('Not allowed');
    }
    if (reportWithContext.report.status !== 'open') {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Report already handled');
    }

    await this.reportRepository.resolve(input.reportId, input.requesterId, input.note);
    await this.notificationService.notifyReportResolved({
      reporterId: reportWithContext.report.reporterId,
      reportId: reportWithContext.report.id,
      outcome: 'resolved',
      threadId: reportWithContext.thread.id,
      postId: reportWithContext.post.id,
      threadTitle: reportWithContext.thread.title,
    });
  }
}
