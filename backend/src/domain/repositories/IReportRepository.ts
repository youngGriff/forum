import { Report, ReportStatus } from '../entities/Report';
import { Pagination } from '../types/Pagination';

export type CreateReportDTO = {
  reporterId: string;
  postId: string;
  reason: string;
};

export type ReportListItem = Report & {
  category: { id: string; name: string; slug: string };
  thread: { id: string; title: string };
};

export interface IReportRepository {
  create(dto: CreateReportDTO): Promise<Report>;
  findById(id: string): Promise<Report | null>;
  findByIdWithCategoryId(id: string): Promise<{ report: Report; categoryId: string } | null>;
  findByIdWithContext(id: string): Promise<{
    report: Report;
    category: { id: string; name: string; slug: string };
    thread: { id: string; title: string };
    post: { id: string; authorId: string; content: string };
  } | null>;
  findByStatus(
    status: ReportStatus,
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }>;
  findByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }>;
  findListByStatus(
    status: ReportStatus,
    pagination: Pagination,
    categoryId?: string,
  ): Promise<{ reports: ReportListItem[]; total: number }>;
  findListByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<{ reports: ReportListItem[]; total: number }>;
  resolve(reportId: string, resolvedBy: string, note: string): Promise<void>;
  dismiss(reportId: string, resolvedBy: string, note: string): Promise<void>;
}
