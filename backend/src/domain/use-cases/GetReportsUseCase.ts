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
    if (this.permissionService.isAdmin(roles)) {
      return this.reportRepository.findByStatus(input.status, input.pagination);
    }

    const moderatedCategoryIds = roles
      .filter((r) => r.role === 'moderator' && r.categoryId !== null)
      .map((r) => r.categoryId) as string[];

    if (moderatedCategoryIds.length === 0) {
      throw new ForbiddenError('Not allowed');
    }

    return this.reportRepository.findByStatusForCategoryIds(
      input.status,
      moderatedCategoryIds,
      input.pagination,
    );
  }
}
