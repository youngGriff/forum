import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { Db } from '../db';
import { categories, posts, reports, threads } from '../db/schema';
import { Report, ReportStatus } from '../../domain/entities/Report';
import {
  CreateReportDTO,
  IReportRepository,
  ReportListItem,
} from '../../domain/repositories/IReportRepository';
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

  async findByIdWithCategoryId(id: string): Promise<{ report: Report; categoryId: string } | null> {
    const rows = await this.db
      .select({ report: reports, categoryId: threads.categoryId })
      .from(reports)
      .innerJoin(posts, eq(posts.id, reports.postId))
      .innerJoin(threads, eq(threads.id, posts.threadId))
      .where(eq(reports.id, id))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return { report: row.report, categoryId: row.categoryId };
  }

  async findByIdWithContext(id: string): Promise<{
    report: Report;
    category: { id: string; name: string; slug: string };
    thread: { id: string; title: string };
    post: { id: string; authorId: string; content: string };
  } | null> {
    const rows = await this.db
      .select({
        report: reports,
        category: { id: categories.id, name: categories.name, slug: categories.slug },
        thread: { id: threads.id, title: threads.title },
        post: { id: posts.id, authorId: posts.authorId, content: posts.content },
      })
      .from(reports)
      .innerJoin(posts, eq(posts.id, reports.postId))
      .innerJoin(threads, eq(threads.id, posts.threadId))
      .innerJoin(categories, eq(categories.id, threads.categoryId))
      .where(eq(reports.id, id))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return { report: row.report, category: row.category, thread: row.thread, post: row.post };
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

  async findByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<{ reports: Report[]; total: number }> {
    if (categoryIds.length === 0) {
      return { reports: [], total: 0 };
    }

    const offset = (pagination.page - 1) * pagination.limit;
    const where = and(eq(reports.status, status), inArray(threads.categoryId, categoryIds));

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({ report: reports })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .where(where)
        .orderBy(desc(reports.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .where(where),
    ]);

    return { reports: rows.map((r) => r.report), total: Number(totalRows[0]?.count ?? 0) };
  }

  async findListByStatus(
    status: ReportStatus,
    pagination: Pagination,
    categoryId?: string,
  ): Promise<{ reports: ReportListItem[]; total: number }> {
    const offset = (pagination.page - 1) * pagination.limit;
    const where = categoryId
      ? and(eq(reports.status, status), eq(threads.categoryId, categoryId))
      : eq(reports.status, status);

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          report: reports,
          category: { id: categories.id, name: categories.name, slug: categories.slug },
          thread: { id: threads.id, title: threads.title },
        })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .innerJoin(categories, eq(categories.id, threads.categoryId))
        .where(where)
        .orderBy(desc(reports.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .where(where),
    ]);

    return {
      reports: rows.map((r) => ({ ...r.report, category: r.category, thread: r.thread })),
      total: Number(totalRows[0]?.count ?? 0),
    };
  }

  async findListByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<{ reports: ReportListItem[]; total: number }> {
    if (categoryIds.length === 0) {
      return { reports: [], total: 0 };
    }

    const offset = (pagination.page - 1) * pagination.limit;
    const where = and(eq(reports.status, status), inArray(threads.categoryId, categoryIds));

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          report: reports,
          category: { id: categories.id, name: categories.name, slug: categories.slug },
          thread: { id: threads.id, title: threads.title },
        })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .innerJoin(categories, eq(categories.id, threads.categoryId))
        .where(where)
        .orderBy(desc(reports.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(reports)
        .innerJoin(posts, eq(posts.id, reports.postId))
        .innerJoin(threads, eq(threads.id, posts.threadId))
        .where(where),
    ]);

    return {
      reports: rows.map((r) => ({ ...r.report, category: r.category, thread: r.thread })),
      total: Number(totalRows[0]?.count ?? 0),
    };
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
