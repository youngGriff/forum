import { ActivityCategoryFilter } from '../types/ActivityCategoryFilter';
import { Thread } from '../entities/Thread';
import { Pagination, PaginatedResult } from '../types/Pagination';
import { ForumHomeThread } from '../types/ForumHomeThread';
import { PublicProfileThread } from '../types/PublicProfileThread';

export interface IThreadRepository {
  findById(id: string): Promise<Thread | null>;
  findByIdIncludingDeleted(id: string): Promise<Thread | null>;
  findByCategory(
    categoryId: string,
    pagination: Pagination,
  ): Promise<PaginatedResult<Thread>>;
  searchByTitle(input: {
    query?: string;
    categoryId?: string;
    authorId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    pagination: Pagination;
  }): Promise<PaginatedResult<Thread>>;
  findPaginatedByAuthor(input: {
    authorId: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<PaginatedResult<PublicProfileThread>>;
  findAuthorCategories(authorId: string): Promise<ActivityCategoryFilter[]>;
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
  restore(threadId: string): Promise<void>;
}
