import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { ApplicationError } from '../ApplicationError';
import { IReportRepository } from '../repositories/IReportRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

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
  ) {}

  async execute(input: ResolveReportInput): Promise<void> {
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

    await this.reportRepository.resolve(input.reportId, input.requesterId, input.note);
  }
}

