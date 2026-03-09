import { Post } from '../entities/Post';
import { Pagination } from '../types/Pagination';

export interface IPostRepository {
  findById(id: string): Promise<Post | null>;
  findByThread(
    threadId: string,
    pagination: Pagination,
    includeDeleted?: boolean,
  ): Promise<{ posts: Post[]; total: number }>;
  create(dto: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post>;
  update(post: Post): Promise<void>;
  softDelete(postId: string, deletedBy: string, reason?: string | null): Promise<void>;
}
