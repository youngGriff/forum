import { and, count, desc, eq } from 'drizzle-orm';
import { Db } from '../db';
import { reports } from '../db/schema';
import { Report, ReportStatus } from '../../domain/entities/Report';
import { CreateReportDTO, IReportRepository } from '../../domain/repositories/IReportRepository';
import { Pagination } from '../../domain/types/Pagination';

export class DrizzleReportRepository implements IReportRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateReportDTO): Promise<Report> {
    const rows = await this.db
      .insert(reports)
      .values({
        reporterId: dto.reporterId,
        postId: dto.postId,
        reason: dto.reason,
      })
      .returning();
    return rows[0];
  }

  async findById(id: string): Promise<Report | null> {
    const rows = await this.db.select().from(reports).where(eq(reports.id, id)).limit(1);
    return rows[0] ?? null;
  }

  async findByStatus(
    status: ReportStatus,
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }> {
    const offset = (pagination.page - 1) * pagination.limit;

    const [reportRows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(reports)
        .where(eq(reports.status, status))
        .orderBy(desc(reports.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db.select({ count: count() }).from(reports).where(eq(reports.status, status)),
    ]);

    return { reports: reportRows, total: Number(totalRows[0]?.count ?? 0) };
  }

  async resolve(reportId: string, resolvedBy: string, note: string): Promise<void> {
    await this.db
      .update(reports)
      .set({ status: 'resolved', resolvedBy, resolveNote: note })
      .where(and(eq(reports.id, reportId), eq(reports.status, 'open')));
  }

  async dismiss(reportId: string, resolvedBy: string, note: string): Promise<void> {
    await this.db
      .update(reports)
      .set({ status: 'dismissed', resolvedBy, resolveNote: note })
      .where(and(eq(reports.id, reportId), eq(reports.status, 'open')));
  }
}

