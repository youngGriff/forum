import { and, count, desc, eq, inArray, ne } from 'drizzle-orm';
import { Db } from '../db';
import { categories, posts, reportNotes, reports, threads } from '../db/schema';
import { Report, ReportStatus } from '../../domain/entities/Report';
import {
  CreateReportDTO,
  DuplicateReportHint,
  IReportRepository,
  ReportWithContext,
  ReportListItem,
} from '../../domain/repositories/IReportRepository';
import { Pagination, PaginatedResult } from '../../domain/types/Pagination';
import { ReportNote } from '../../domain/entities/ReportNote';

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

  async findByIdWithContext(id: string): Promise<ReportWithContext | null> {
    const baseRows = await this.db
      .select({
        report: reports,
        category: { id: categories.id, name: categories.name, slug: categories.slug },
        thread: {
          id: threads.id,
          title: threads.title,
          deletedAt: threads.deletedAt,
          deletedBy: threads.deletedBy,
        },
        post: {
          id: posts.id,
          authorId: posts.authorId,
          content: posts.content,
          deletedAt: posts.deletedAt,
          deletedBy: posts.deletedBy,
          deleteReason: posts.deleteReason,
        },
      })
      .from(reports)
      .innerJoin(posts, eq(posts.id, reports.postId))
      .innerJoin(threads, eq(threads.id, posts.threadId))
      .innerJoin(categories, eq(categories.id, threads.categoryId))
      .where(eq(reports.id, id))
      .limit(1);

    const row = baseRows[0];
    if (!row) return null;

    const [noteRows, duplicateRows] = await Promise.all([
      this.db
        .select()
        .from(reportNotes)
        .where(eq(reportNotes.reportId, id))
        .orderBy(desc(reportNotes.createdAt)),
      this.db
        .select({
          id: reports.id,
          reporterId: reports.reporterId,
          status: reports.status,
          reason: reports.reason,
          createdAt: reports.createdAt,
        })
        .from(reports)
        .where(and(eq(reports.postId, row.report.postId), ne(reports.id, id)))
        .orderBy(desc(reports.createdAt))
        .limit(10),
    ]);

    return {
      report: row.report,
      category: row.category,
      thread: row.thread,
      post: row.post,
      notes: noteRows,
      duplicates: duplicateRows,
    };
  }

  async findByStatus(
    status: ReportStatus,
    pagination: Pagination,
  ): Promise<PaginatedResult<Report>> {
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

    return {
      items: reportRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: reportRows.length,
        offset,
      },
    };
  }

  async findByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<PaginatedResult<Report>> {
    if (categoryIds.length === 0) {
      return { items: [], pagination: { totalLength: 0, currentLength: 0, offset: 0 } };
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

    return {
      items: rows.map((r) => r.report),
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: rows.length,
        offset,
      },
    };
  }

  async findListByStatus(
    status: ReportStatus,
    pagination: Pagination,
    categoryId?: string,
  ): Promise<PaginatedResult<ReportListItem>> {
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
      items: rows.map((r) => ({ ...r.report, category: r.category, thread: r.thread })),
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: rows.length,
        offset,
      },
    };
  }

  async findListByStatusForCategoryIds(
    status: ReportStatus,
    categoryIds: string[],
    pagination: Pagination,
  ): Promise<PaginatedResult<ReportListItem>> {
    if (categoryIds.length === 0) {
      return { items: [], pagination: { totalLength: 0, currentLength: 0, offset: 0 } };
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
      items: rows.map((r) => ({ ...r.report, category: r.category, thread: r.thread })),
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: rows.length,
        offset,
      },
    };
  }

  async addNote(reportId: string, authorUserId: string, note: string): Promise<ReportNote> {
    const rows = await this.db
      .insert(reportNotes)
      .values({
        reportId,
        authorUserId,
        note,
      })
      .returning();

    return rows[0];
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
