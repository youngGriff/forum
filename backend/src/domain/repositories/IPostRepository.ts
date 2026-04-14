import { ActivityCategoryFilter } from '../types/ActivityCategoryFilter.js';
import { Post } from '../entities/Post';
import { Pagination } from '../types/Pagination';
import { PublicProfilePost } from '../types/PublicProfilePost.js';
import { PostSearchRecord } from '../types/PostSearchRecord';

export interface IPostRepository {
  findById(id: string): Promise<Post | null>;
  findByIdIncludingDeleted(id: string): Promise<Post | null>;
  findByThread(
    threadId: string,
    pagination: Pagination,
    includeDeleted?: boolean,
  ): Promise<{ posts: Post[]; total: number }>;
  searchByContent(input: {
    query?: string;
    categoryId?: string;
    authorId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    pagination: Pagination;
  }): Promise<{ posts: PostSearchRecord[]; total: number }>;
  findPaginatedByAuthor(input: {
    authorId: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<{ posts: PublicProfilePost[]; total: number }>;
  findAuthorCategories(authorId: string): Promise<ActivityCategoryFilter[]>;
  countCreatedSince(since: Date): Promise<number>;
  findRecentByAuthor(authorId: string, limit: number): Promise<PublicProfilePost[]>;
  countByAuthor(authorId: string): Promise<number>;
  create(dto: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post>;
  update(post: Post): Promise<void>;
  softDelete(postId: string, deletedBy: string, reason?: string | null): Promise<void>;
  restore(postId: string): Promise<void>;
}
