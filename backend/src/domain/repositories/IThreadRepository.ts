import { Thread } from '../entities/Thread';
import { Pagination } from '../types/Pagination';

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
  create(dto: Omit<Thread, 'id' | 'createdAt' | 'updatedAt'>): Promise<Thread>;
  update(thread: Thread): Promise<void>;
  incrementViewCount(threadId: string): Promise<void>;
  softDelete(threadId: string, deletedBy: string): Promise<void>;
}
