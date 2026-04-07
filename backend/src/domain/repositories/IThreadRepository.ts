import { Thread } from '../entities/Thread';
import { Pagination } from '../types/Pagination';
import { ForumHomeThread } from '../types/ForumHomeThread.js';
import { PublicProfileThread } from '../types/PublicProfileThread.js';

export interface IThreadRepository {
  findById(id: string): Promise<Thread | null>;
  findByCategory(
    categoryId: string,
    pagination: Pagination,
  ): Promise<{ threads: Thread[]; total: number }>;
  searchByTitle(input: {
    query: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<{ threads: Thread[]; total: number }>;
  findRecent(limit: number): Promise<ForumHomeThread[]>;
  findTrending(input: { limit: number; since: Date }): Promise<ForumHomeThread[]>;
  countCreatedSince(since: Date): Promise<number>;
  countActiveCategoriesSince(since: Date): Promise<number>;
  findRecentByAuthor(authorId: string, limit: number): Promise<PublicProfileThread[]>;
  countByAuthor(authorId: string): Promise<number>;
  create(dto: Omit<Thread, 'id' | 'createdAt' | 'updatedAt'>): Promise<Thread>;
  update(thread: Thread): Promise<void>;
  incrementViewCount(threadId: string): Promise<void>;
  softDelete(threadId: string, deletedBy: string): Promise<void>;
}
