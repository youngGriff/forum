import { and, count, desc, eq, ilike, isNull, sql } from 'drizzle-orm';
import { Db } from '../db';
import { categories, threads } from '../db/schema';
import { Thread } from '../../domain/entities/Thread';
import { IThreadRepository } from '../../domain/repositories/IThreadRepository';
import { Pagination } from '../../domain/types/Pagination';
import { PublicProfileThread } from '../../domain/types/PublicProfileThread.js';

export class DrizzleThreadRepository implements IThreadRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<Thread | null> {
    const rows = await this.db
      .select()
      .from(threads)
      .where(and(eq(threads.id, id), isNull(threads.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByCategory(
    categoryId: string,
    pagination: Pagination,
  ): Promise<{ threads: Thread[]; total: number }> {
    const offset = (pagination.page - 1) * pagination.limit;

    const [threadRows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(threads)
        .where(and(eq(threads.categoryId, categoryId), isNull(threads.deletedAt)))
        .orderBy(desc(threads.isPinned), desc(threads.updatedAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(threads)
        .where(and(eq(threads.categoryId, categoryId), isNull(threads.deletedAt))),
    ]);

    return {
      threads: threadRows,
      total: Number(totalRows[0]?.count ?? 0),
    };
  }

  async searchByTitle(input: {
    query: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<{ threads: Thread[]; total: number }> {
    const offset = (input.pagination.page - 1) * input.pagination.limit;
    const filters = [
      isNull(threads.deletedAt),
      ilike(threads.title, `%${input.query}%`),
      ...(input.categoryId ? [eq(threads.categoryId, input.categoryId)] : []),
    ];

    const whereClause = and(...filters);

    const [threadRows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(threads)
        .where(whereClause)
        .orderBy(desc(threads.isPinned), desc(threads.updatedAt))
        .limit(input.pagination.limit)
        .offset(offset),
      this.db.select({ count: count() }).from(threads).where(whereClause),
    ]);

    return {
      threads: threadRows,
      total: Number(totalRows[0]?.count ?? 0),
    };
  }

  async findRecentByAuthor(authorId: string, limit: number): Promise<PublicProfileThread[]> {
    return this.db
      .select({
        id: threads.id,
        title: threads.title,
        isPinned: threads.isPinned,
        isLocked: threads.isLocked,
        viewCount: threads.viewCount,
        createdAt: threads.createdAt,
        updatedAt: threads.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
      })
      .from(threads)
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .where(and(eq(threads.authorId, authorId), isNull(threads.deletedAt)))
      .orderBy(desc(threads.updatedAt))
      .limit(limit);
  }

  async countByAuthor(authorId: string): Promise<number> {
    const rows = await this.db
      .select({ count: count() })
      .from(threads)
      .where(and(eq(threads.authorId, authorId), isNull(threads.deletedAt)));

    return Number(rows[0]?.count ?? 0);
  }

  async create(dto: Omit<Thread, 'id' | 'createdAt' | 'updatedAt'>): Promise<Thread> {
    const rows = await this.db
      .insert(threads)
      .values({
        title: dto.title,
        categoryId: dto.categoryId,
        authorId: dto.authorId,
        isPinned: dto.isPinned,
        isLocked: dto.isLocked,
        viewCount: dto.viewCount,
        deletedAt: dto.deletedAt,
        deletedBy: dto.deletedBy,
      })
      .returning();

    return rows[0];
  }

  async update(thread: Thread): Promise<void> {
    await this.db
      .update(threads)
      .set({
        title: thread.title,
        categoryId: thread.categoryId,
        authorId: thread.authorId,
        isPinned: thread.isPinned,
        isLocked: thread.isLocked,
        viewCount: thread.viewCount,
        deletedAt: thread.deletedAt,
        deletedBy: thread.deletedBy,
        updatedAt: new Date(),
      })
      .where(eq(threads.id, thread.id));
  }

  async incrementViewCount(threadId: string): Promise<void> {
    await this.db
      .update(threads)
      .set({ viewCount: sql`${threads.viewCount} + 1`, updatedAt: new Date() })
      .where(eq(threads.id, threadId));
  }

  async softDelete(threadId: string, deletedBy: string): Promise<void> {
    await this.db
      .update(threads)
      .set({ deletedAt: new Date(), deletedBy, updatedAt: new Date() })
      .where(eq(threads.id, threadId));
  }
}
