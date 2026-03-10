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
    if (!this.permissionService.isAdmin(roles)) {
      throw new ForbiddenError('Admin only');
    }

    const report = await this.reportRepository.findById(input.reportId);
    if (!report) {
      throw new NotFoundError('Report not found');
    }
    if (report.status !== 'open') {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Report already handled');
    }

    await this.reportRepository.dismiss(input.reportId, input.requesterId, input.note);
  }
}

