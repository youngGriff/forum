import { ForbiddenError } from '../errors';
import { Pagination } from '../types/Pagination';
import { Report, ReportStatus } from '../entities/Report';
import { IReportRepository } from '../repositories/IReportRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { IPermissionService } from '../services/IPermissionService';

export type GetReportsInput = {
  requesterId: string;
  status: ReportStatus;
  pagination: Pagination;
};

export class GetReportsUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(
    input: GetReportsInput,
  ): Promise<{ reports: Report[]; total: number }> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isAdmin(roles)) {
      throw new ForbiddenError('Admin only');
    }

    return this.reportRepository.findByStatus(input.status, input.pagination);
  }
}

