import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Db } from '../db';
import { categories, files, posts, savedPosts, threads, users } from '../db/schema';
import { ISavedPostRepository } from '../../domain/repositories/ISavedPostRepository';
import { SavedPost } from '../../domain/types/SavedPost';
import { toUserAvatarPayload } from './userAvatarPayload';

export class DrizzleSavedPostRepository implements ISavedPostRepository {
  constructor(private readonly db: Db) {}

  async save(userId: string, postId: string): Promise<void> {
    await this.db
      .insert(savedPosts)
      .values({ userId, postId })
      .onConflictDoNothing({
        target: [savedPosts.userId, savedPosts.postId],
      });
  }

  async unsave(userId: string, postId: string): Promise<void> {
    await this.db
      .delete(savedPosts)
      .where(and(eq(savedPosts.userId, userId), eq(savedPosts.postId, postId)));
  }

  async findSavedPostIds(userId: string, postIds: string[]): Promise<string[]> {
    if (postIds.length === 0) {
      return [];
    }

    const rows = await this.db
      .select({ postId: savedPosts.postId })
      .from(savedPosts)
      .where(and(eq(savedPosts.userId, userId), inArray(savedPosts.postId, postIds)));

    return rows.map((row) => row.postId);
  }

  async findSavedPosts(userId: string, limit: number): Promise<SavedPost[]> {
    const rows = await this.db
      .select({
        id: posts.id,
        threadId: posts.threadId,
        authorId: posts.authorId,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        savedAt: savedPosts.createdAt,
        excerpt: sql<string>`left(${posts.content}, 280)`,
        thread: {
          id: threads.id,
          title: threads.title,
        },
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
      .from(savedPosts)
      .innerJoin(posts, eq(savedPosts.postId, posts.id))
      .innerJoin(threads, eq(posts.threadId, threads.id))
      .innerJoin(categories, eq(threads.categoryId, categories.id))
      .innerJoin(users, eq(posts.authorId, users.id))
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(eq(savedPosts.userId, userId), isNull(posts.deletedAt), isNull(threads.deletedAt)))
      .orderBy(desc(savedPosts.createdAt))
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
}
