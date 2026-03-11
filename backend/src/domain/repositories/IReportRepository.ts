import { Report, ReportStatus } from '../entities/Report';
import { Pagination } from '../types/Pagination';

export type CreateReportDTO = {
  reporterId: string;
  postId: string;
  reason: string;
};

export interface IReportRepository {
  create(dto: CreateReportDTO): Promise<Report>;
  findById(id: string): Promise<Report | null>;
  findByIdWithCategoryId(id: string): Promise<{ report: Report; categoryId: string } | null>;
  findByStatus(
    status: ReportStatus,
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }>;
  findByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }>;
  resolve(reportId: string, resolvedBy: string, note: string): Promise<void>;
  dismiss(reportId: string, resolvedBy: string, note: string): Promise<void>;
}
