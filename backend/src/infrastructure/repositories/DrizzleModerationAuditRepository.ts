import { SQL, and, count, desc, eq, inArray } from 'drizzle-orm';
import { Db } from '../db';
import { categories, moderationAuditLogs, reports, threads } from '../db/schema';
import {
  CreateModerationAuditLogDTO,
  IModerationAuditRepository,
  ModerationAuditLogFilters,
} from '../../domain/repositories/IModerationAuditRepository';
import { ModerationAuditLog } from '../../domain/entities/ModerationAuditLog';

export class DrizzleModerationAuditRepository implements IModerationAuditRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateModerationAuditLogDTO): Promise<ModerationAuditLog> {
    const rows = await this.db
      .insert(moderationAuditLogs)
      .values({
        action: dto.action,
        actorUserId: dto.actorUserId,
        targetUserId: dto.targetUserId ?? null,
        categoryId: dto.categoryId ?? null,
        threadId: dto.threadId ?? null,
        postId: dto.postId ?? null,
        reportId: dto.reportId ?? null,
        metadata: dto.metadata ?? {},
      })
      .returning();

    return rows[0];
  }

  async findMany(filters: ModerationAuditLogFilters) {
    if (filters.allowedCategoryIds && filters.allowedCategoryIds.length === 0) {
      return { logs: [], total: 0 };
    }

    const offset = (filters.pagination.page - 1) * filters.pagination.limit;
    const where = this.buildWhere(filters);

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          log: moderationAuditLogs,
          category: {
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
          },
          thread: {
            id: threads.id,
            title: threads.title,
          },
          report: {
            id: reports.id,
          },
        })
        .from(moderationAuditLogs)
        .leftJoin(categories, eq(moderationAuditLogs.categoryId, categories.id))
        .leftJoin(threads, eq(moderationAuditLogs.threadId, threads.id))
        .leftJoin(reports, eq(moderationAuditLogs.reportId, reports.id))
        .where(where)
        .orderBy(desc(moderationAuditLogs.createdAt))
        .limit(filters.pagination.limit)
        .offset(offset),
      this.db.select({ count: count() }).from(moderationAuditLogs).where(where),
    ]);

    return {
      logs: rows.map((row) => ({
        ...row.log,
        category: row.category?.id ? row.category : null,
        thread: row.thread?.id ? row.thread : null,
        report: row.report?.id ? row.report : null,
      })),
      total: Number(totalRows[0]?.count ?? 0),
    };
  }

  private buildWhere(filters: ModerationAuditLogFilters): SQL<unknown> | undefined {
    const conditions: SQL<unknown>[] = [];

    if (filters.action) {
      conditions.push(eq(moderationAuditLogs.action, filters.action));
    }

    if (filters.categoryId) {
      conditions.push(eq(moderationAuditLogs.categoryId, filters.categoryId));
    }

    if (filters.reportId) {
      conditions.push(eq(moderationAuditLogs.reportId, filters.reportId));
    }

    if (filters.threadId) {
      conditions.push(eq(moderationAuditLogs.threadId, filters.threadId));
    }

    if (filters.targetUserId) {
      conditions.push(eq(moderationAuditLogs.targetUserId, filters.targetUserId));
    }

    if (filters.allowedCategoryIds) {
      conditions.push(inArray(moderationAuditLogs.categoryId, filters.allowedCategoryIds));
    }

    if (conditions.length === 0) {
      return undefined;
    }

    return and(...conditions);
  }
}
