import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { Db } from '../db';
import { categories, posts, threads } from '../db/schema';
import { Post } from '../../domain/entities/Post';
import { IPostRepository } from '../../domain/repositories/IPostRepository';
import { ActivityCategoryFilter } from '../../domain/types/ActivityCategoryFilter';
import { Pagination, PaginatedResult } from '../../domain/types/Pagination';
import { PublicProfilePost } from '../../domain/types/PublicProfilePost';
import { PostSearchRecord } from '../../domain/types/PostSearchRecord';

export class DrizzlePostRepository implements IPostRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<Post | null> {
    const rows = await this.db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), isNull(posts.deletedAt)))
      .limit(1);

    return rows[0] ?? null;
  }

  async findByIds(ids: string[]): Promise<Post[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.db
      .select()
      .from(posts)
      .where(and(inArray(posts.id, ids), isNull(posts.deletedAt)));
  }

  async findByIdIncludingDeleted(id: string): Promise<Post | null> {
    const rows = await this.db.select().from(posts).where(eq(posts.id, id)).limit(1);
    return rows[0] ?? null;
  }

  async findByThread(
    threadId: string,
    pagination: Pagination,
    includeDeleted = false,
  ): Promise<PaginatedResult<Post>> {
    const offset = (pagination.page - 1) * pagination.limit;
    const baseCondition = includeDeleted
      ? eq(posts.threadId, threadId)
      : and(eq(posts.threadId, threadId), isNull(posts.deletedAt));

    const [postRows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(posts)
        .where(baseCondition)
        .orderBy(asc(posts.createdAt))
        .limit(pagination.limit)
        .offset(offset),
      this.db.select({ count: count() }).from(posts).where(baseCondition),
    ]);

    return {
      items: postRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: postRows.length,
        offset,
      },
    };
  }

  async searchByContent(input: {
    query?: string;
    categoryId?: string;
    authorId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    pagination: Pagination;
  }): Promise<PaginatedResult<PostSearchRecord>> {
    const normalizedQuery = input.query?.trim() ?? '';

    const offset = (input.pagination.page - 1) * input.pagination.limit;
    const tsQuery = sql`websearch_to_tsquery('simple', ${normalizedQuery})`;
    const searchVector = sql`to_tsvector('simple', ${posts.content})`;
    const ftsMatch = sql`${searchVector} @@ ${tsQuery}`;
    const trigramMatch = ilike(posts.content, `%${normalizedQuery}%`);
    const rank = normalizedQuery
      ? sql<number>`ts_rank(${searchVector}, ${tsQuery})`
      : sql<number>`0`;
    const trigramScore = normalizedQuery
      ? sql<number>`word_similarity(${normalizedQuery}, ${posts.content})`
      : sql<number>`0`;
    const excerpt = normalizedQuery
      ? sql<string>`case
          when ${trigramMatch} then regexp_replace(
            left(${posts.content}, 320),
            ${`(${normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`},
            '<<\\1>>',
            'ig'
          )
          when ${ftsMatch} then ts_headline(
            'simple',
            ${posts.content},
            ${tsQuery},
            'StartSel=<<, StopSel=>>, MaxWords=24, MinWords=12, ShortWord=2, MaxFragments=2, FragmentDelimiter=" … "'
          )
          else left(${posts.content}, 240)
        end`
      : sql<string>`left(${posts.content}, 240)`;

    const filters = [
      isNull(posts.deletedAt),
      isNull(threads.deletedAt),
      ...(normalizedQuery ? [or(ftsMatch, trigramMatch)] : []),
      ...(input.categoryId ? [eq(threads.categoryId, input.categoryId)] : []),
      ...(input.authorId ? [eq(posts.authorId, input.authorId)] : []),
      ...(input.dateFrom ? [gte(posts.createdAt, input.dateFrom)] : []),
      ...(input.dateTo ? [lte(posts.createdAt, input.dateTo)] : []),
    ];

    const whereClause = and(...filters);

    const [postRows, totalRows] = await Promise.all([
      this.db
        .select({
          id: posts.id,
          threadId: posts.threadId,
          authorId: posts.authorId,
          createdAt: posts.createdAt,
          updatedAt: posts.updatedAt,
          excerpt,
          rank,
          thread: {
            id: threads.id,
            title: threads.title,
          },
          category: {
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
          },
        })
        .from(posts)
        .innerJoin(threads, eq(posts.threadId, threads.id))
        .innerJoin(categories, eq(threads.categoryId, categories.id))
        .where(whereClause)
        .orderBy(
          ...(normalizedQuery
            ? [desc(rank), desc(trigramScore), desc(posts.createdAt)]
            : [desc(posts.createdAt)]),
        )
        .limit(input.pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(posts)
        .innerJoin(threads, eq(posts.threadId, threads.id))
        .where(whereClause),
    ]);

    return {
      items: postRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: postRows.length,
        offset,
      },
    };
  }

  async findPaginatedByAuthor(input: {
    authorId: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<PaginatedResult<PublicProfilePost>> {
    const offset = (input.pagination.page - 1) * input.pagination.limit;
    const filters = [
      eq(posts.authorId, input.authorId),
      isNull(posts.deletedAt),
      isNull(threads.deletedAt),
      ...(input.categoryId ? [eq(threads.categoryId, input.categoryId)] : []),
    ];
    const whereClause = and(...filters);

    const [postRows, totalRows] = await Promise.all([
      this.db
        .select({
          id: posts.id,
          threadId: posts.threadId,
          createdAt: posts.createdAt,
          updatedAt: posts.updatedAt,
          excerpt: sql<string>`left(${posts.content}, 240)`,
          thread: {
            id: threads.id,
            title: threads.title,
          },
          category: {
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
          },
        })
        .from(posts)
        .innerJoin(threads, eq(posts.threadId, threads.id))
        .innerJoin(categories, eq(threads.categoryId, categories.id))
        .where(whereClause)
        .orderBy(desc(posts.createdAt))
        .limit(input.pagination.limit)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(posts)
        .innerJoin(threads, eq(posts.threadId, threads.id))
        .where(whereClause),
    ]);

    return {
      items: postRows,
      pagination: {
        totalLength: Number(totalRows[0]?.count ?? 0),
        currentLength: postRows.length,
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
      .from(posts)
      .innerJoin(threads, eq(posts.threadId, threads.id))
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .where(and(eq(posts.authorId, authorId), isNull(posts.deletedAt), isNull(threads.deletedAt)))
      .orderBy(categories.name);
  }

  async countCreatedSince(since: Date): Promise<number> {
    const rows = await this.db
      .select({ count: count() })
      .from(posts)
      .innerJoin(threads, eq(posts.threadId, threads.id))
      .where(and(isNull(posts.deletedAt), isNull(threads.deletedAt), gte(posts.createdAt, since)));

    return Number(rows[0]?.count ?? 0);
  }

  async findRecentByAuthor(authorId: string, limit: number): Promise<PublicProfilePost[]> {
    return this.db
      .select({
        id: posts.id,
        threadId: posts.threadId,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        excerpt: sql<string>`left(${posts.content}, 240)`,
        thread: {
          id: threads.id,
          title: threads.title,
        },
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
      })
      .from(posts)
      .innerJoin(threads, eq(posts.threadId, threads.id))
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .where(and(eq(posts.authorId, authorId), isNull(posts.deletedAt), isNull(threads.deletedAt)))
      .orderBy(desc(posts.createdAt))
      .limit(limit);
  }

  async countByAuthor(authorId: string): Promise<number> {
    const rows = await this.db
      .select({ count: count() })
      .from(posts)
      .innerJoin(threads, eq(posts.threadId, threads.id))
      .where(and(eq(posts.authorId, authorId), isNull(posts.deletedAt), isNull(threads.deletedAt)));

    return Number(rows[0]?.count ?? 0);
  }

  async create(dto: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post> {
    const rows = await this.db
      .insert(posts)
      .values({
        content: dto.content,
        threadId: dto.threadId,
        authorId: dto.authorId,
        quoteIds: dto.quoteIds,
        deletedAt: dto.deletedAt,
        deletedBy: dto.deletedBy,
        deleteReason: dto.deleteReason,
      })
      .returning();

    return rows[0];
  }

  async update(post: Post): Promise<void> {
    await this.db
      .update(posts)
      .set({
        content: post.content,
        threadId: post.threadId,
        authorId: post.authorId,
        quoteIds: post.quoteIds,
        deletedAt: post.deletedAt,
        deletedBy: post.deletedBy,
        deleteReason: post.deleteReason,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, post.id));
  }

  async softDelete(postId: string, deletedBy: string, reason?: string | null): Promise<void> {
    await this.db
      .update(posts)
      .set({
        deletedAt: new Date(),
        deletedBy,
        deleteReason: reason ?? null,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));
  }

  async restore(postId: string): Promise<void> {
    await this.db
      .update(posts)
      .set({
        deletedAt: null,
        deletedBy: null,
        deleteReason: null,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));
  }
}
