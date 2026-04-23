import { ForbiddenError } from '../../../errors';
import { Pagination, PaginatedResult } from '../../../types/Pagination';
import { ReportStatus } from '../../../entities/Report';
import { ReportListItem } from '../../../repositories/IReportRepository';
import { IReportRepository } from '../../../repositories/IReportRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type GetReportsInput = {
  requesterId: string;
  status: ReportStatus;
  pagination: Pagination;
  categoryId?: string;
};

export class GetReportsUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
  ) {}

  async execute(input: GetReportsInput): Promise<PaginatedResult<ReportListItem>> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (this.permissionService.isAdmin(roles)) {
      return this.reportRepository.findListByStatus(
        input.status,
        input.pagination,
        input.categoryId,
      );
    }

    const moderatedCategoryIds = roles
      .filter((r) => r.role === 'moderator' && r.categoryId !== null)
      .map((r) => r.categoryId) as string[];

    if (moderatedCategoryIds.length === 0) {
      throw new ForbiddenError('Not allowed');
    }

    if (input.categoryId && !moderatedCategoryIds.includes(input.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }

    return this.reportRepository.findListByStatusForCategoryIds(
      input.status,
      input.categoryId ? [input.categoryId] : moderatedCategoryIds,
      input.pagination,
    );
  }
}
