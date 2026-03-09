import { and, asc, count, eq, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { posts } from '../db/schema';
import { Post } from '../../domain/entities/Post';
import { IPostRepository } from '../../domain/repositories/IPostRepository';
import { Pagination } from '../../domain/types/Pagination';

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

  async findByThread(
    threadId: string,
    pagination: Pagination,
    includeDeleted = false,
  ): Promise<{ posts: Post[]; total: number }> {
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
      posts: postRows,
      total: Number(totalRows[0]?.count ?? 0),
    };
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
}
