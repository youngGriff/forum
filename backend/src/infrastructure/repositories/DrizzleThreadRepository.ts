import { and, count, desc, eq, gte, ilike, isNull, lte, sql } from 'drizzle-orm';
import { Db } from '../db';
import { categories, files, threads, users } from '../db/schema';
import { Thread } from '../../domain/entities/Thread';
import { IThreadRepository } from '../../domain/repositories/IThreadRepository';
import { ActivityCategoryFilter } from '../../domain/types/ActivityCategoryFilter';
import { Pagination, PaginatedResult } from '../../domain/types/Pagination';
import { ForumHomeThread } from '../../domain/types/ForumHomeThread';
import { PublicProfileThread } from '../../domain/types/PublicProfileThread';
import { toUserAvatarPayload } from './userAvatarPayload';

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

  async findByIdIncludingDeleted(id: string): Promise<Thread | null> {
    const rows = await this.db.select().from(threads).where(eq(threads.id, id)).limit(1);
    return rows[0] ?? null;
  }

  async findByCategory(
    categoryId: string,
    pagination: Pagination,
  ): Promise<PaginatedResult<Thread>> {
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
      items: threadRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: threadRows.length,
        offset,
      },
    };
  }

  async searchByTitle(input: {
    query?: string;
    categoryId?: string;
    authorId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    pagination: Pagination;
  }): Promise<PaginatedResult<Thread>> {
    const offset = (input.pagination.page - 1) * input.pagination.limit;
    const filters = [
      isNull(threads.deletedAt),
      ...(input.query ? [ilike(threads.title, `%${input.query}%`)] : []),
      ...(input.categoryId ? [eq(threads.categoryId, input.categoryId)] : []),
      ...(input.authorId ? [eq(threads.authorId, input.authorId)] : []),
      ...(input.dateFrom ? [gte(threads.createdAt, input.dateFrom)] : []),
      ...(input.dateTo ? [lte(threads.createdAt, input.dateTo)] : []),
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
      items: threadRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: threadRows.length,
        offset,
      },
    };
  }

  async findPaginatedByAuthor(input: {
    authorId: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<PaginatedResult<PublicProfileThread>> {
    const offset = (input.pagination.page - 1) * input.pagination.limit;
    const whereClause = and(
      eq(threads.authorId, input.authorId),
      isNull(threads.deletedAt),
      ...(input.categoryId ? [eq(threads.categoryId, input.categoryId)] : []),
    );

    const [threadRows, totalRows] = await Promise.all([
      this.db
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
        .where(whereClause)
        .orderBy(desc(threads.updatedAt))
        .limit(input.pagination.limit)
        .offset(offset),
      this.db.select({ count: count() }).from(threads).where(whereClause),
    ]);

    return {
      items: threadRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: threadRows.length,
        offset,
      },
    };
  }

  async findAuthorCategories(authorId: string): Promise<ActivityCategoryFilter[]> {
    return this.db
      .selectDistinct({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(threads)
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .where(and(eq(threads.authorId, authorId), isNull(threads.deletedAt)))
      .orderBy(categories.name);
  }

  async findRecent(limit: number): Promise<ForumHomeThread[]> {
    const rows = await this.db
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
        author: {
          id: users.id,
          username: users.username,
          avatarPublicUrl: files.publicUrl,
          avatarFileType: files.type,
        },
      })
      .from(threads)
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .innerJoin(users, eq(threads.authorId, users.id))
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(isNull(threads.deletedAt), isNull(users.deletedAt)))
      .orderBy(desc(threads.updatedAt))
      .limit(limit);
    return rows.map((row) => ({
      ...row,
      author: {
        id: row.author.id,
        username: row.author.username,
        avatar: toUserAvatarPayload(row.author.avatarFileType, row.author.avatarPublicUrl),
      },
    }));
  }

  async findTrending(input: { limit: number; since: Date }): Promise<ForumHomeThread[]> {
    const sinceIso = input.since.toISOString();
    const trendingScore = sql<number>`
      (${threads.viewCount} * 1.0)
      + (extract(epoch from (${threads.updatedAt} - ${sinceIso}::timestamptz)) / 3600.0)
    `;

    const rows = await this.db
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
        author: {
          id: users.id,
          username: users.username,
          avatarPublicUrl: files.publicUrl,
          avatarFileType: files.type,
        },
      })
      .from(threads)
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .innerJoin(users, eq(threads.authorId, users.id))
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(
        and(
          isNull(threads.deletedAt),
          isNull(users.deletedAt),
          gte(threads.updatedAt, input.since),
        ),
      )
      .orderBy(desc(trendingScore), desc(threads.viewCount), desc(threads.updatedAt))
      .limit(input.limit);
    return rows.map((row) => ({
      ...row,
      author: {
        id: row.author.id,
        username: row.author.username,
        avatar: toUserAvatarPayload(row.author.avatarFileType, row.author.avatarPublicUrl),
      },
    }));
  }

  async countCreatedSince(since: Date): Promise<number> {
    const rows = await this.db
      .select({ count: count() })
      .from(threads)
      .where(and(isNull(threads.deletedAt), gte(threads.createdAt, since)));

    return Number(rows[0]?.count ?? 0);
  }

  async countActiveCategoriesSince(since: Date): Promise<number> {
    const rows = await this.db
      .select({
        count: sql<number>`count(distinct ${threads.categoryId})`,
      })
      .from(threads)
      .where(and(isNull(threads.deletedAt), gte(threads.updatedAt, since)));

    return Number(rows[0]?.count ?? 0);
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

  async restore(threadId: string): Promise<void> {
    await this.db
      .update(threads)
      .set({ deletedAt: null, deletedBy: null, updatedAt: new Date() })
      .where(eq(threads.id, threadId));
  }
}
