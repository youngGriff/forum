import { ActivityCategoryFilter } from '../types/ActivityCategoryFilter';
import { Post } from '../entities/Post';
import { Pagination, PaginatedResult } from '../types/Pagination';
import { PublicProfilePost } from '../types/PublicProfilePost';
import { PostSearchRecord } from '../types/PostSearchRecord';

export interface IPostRepository {
  findById(id: string): Promise<Post | null>;
  findByIds(ids: string[]): Promise<Post[]>;
  findByIdIncludingDeleted(id: string): Promise<Post | null>;
  findByThread(
    threadId: string,
    pagination: Pagination,
    includeDeleted?: boolean,
  ): Promise<PaginatedResult<Post>>;
  searchByContent(input: {
    query?: string;
    categoryId?: string;
    authorId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    pagination: Pagination;
  }): Promise<PaginatedResult<PostSearchRecord>>;
  findPaginatedByAuthor(input: {
    authorId: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<PaginatedResult<PublicProfilePost>>;
  findAuthorCategories(authorId: string): Promise<ActivityCategoryFilter[]>;
  countCreatedSince(since: Date): Promise<number>;
  findRecentByAuthor(authorId: string, limit: number): Promise<PublicProfilePost[]>;
  countByAuthor(authorId: string): Promise<number>;
  create(dto: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post>;
  update(post: Post): Promise<void>;
  softDelete(postId: string, deletedBy: string, reason?: string | null): Promise<void>;
  restore(postId: string): Promise<void>;
}
