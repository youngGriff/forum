import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { ApplicationError } from '../ApplicationError';
import { IReportRepository } from '../repositories/IReportRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

export type DismissReportInput = {
  requesterId: string;
  reportId: string;
  note: string;
};

export class DismissReportUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(input: DismissReportInput): Promise<void> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    const reportWithCategory = await this.reportRepository.findByIdWithCategoryId(input.reportId);
    if (!reportWithCategory) {
      throw new NotFoundError('Report not found');
    }
    if (!this.permissionService.isModeratorOf(roles, reportWithCategory.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }
    if (reportWithCategory.report.status !== 'open') {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Report already handled');
    }

    await this.reportRepository.dismiss(input.reportId, input.requesterId, input.note);
  }
}
