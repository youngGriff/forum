import { Report, ReportStatus } from '../entities/Report';
import { ReportNote } from '../entities/ReportNote.js';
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

export type DuplicateReportHint = {
  id: string;
  reporterId: string;
  status: ReportStatus;
  reason: string;
  createdAt: Date;
};

export type ReportWithContext = {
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
  notes: ReportNote[];
  duplicates: DuplicateReportHint[];
};

export interface IReportRepository {
  create(dto: CreateReportDTO): Promise<Report>;
  findById(id: string): Promise<Report | null>;
  findByIdWithCategoryId(id: string): Promise<{ report: Report; categoryId: string } | null>;
  findByIdWithContext(id: string): Promise<ReportWithContext | null>;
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
  addNote(reportId: string, authorUserId: string, note: string): Promise<ReportNote>;
  resolve(reportId: string, resolvedBy: string, note: string): Promise<void>;
  dismiss(reportId: string, resolvedBy: string, note: string): Promise<void>;
}
