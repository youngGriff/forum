import { NotFoundError } from '../../errors';
import { ICategoryRepository } from '../../repositories/ICategoryRepository';
import { IThreadRepository } from '../../repositories/IThreadRepository';
import { IUserRepository } from '../../repositories/IUserRepository';
import { Pagination } from '../../types/Pagination';
import { ThreadWithAuthor } from '../../types/ThreadWithAuthor';

export class GetCategoryThreadsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(
    slug: string,
    pagination: Pagination,
  ): Promise<{
    category: { id: string; name: string; slug: string; description: string; displayOrder: number };
    threads: ThreadWithAuthor[];
    total: number;
  }> {
    const category = await this.categoryRepository.findBySlug(slug);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const { threads, total } = await this.threadRepository.findByCategory(category.id, pagination);
    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set(threads.map((thread) => thread.authorId))),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));

    return {
      category,
      threads: threads
        .map((thread) => {
          const author = authorMap.get(thread.authorId);
          if (!author) {
            return null;
          }

          return { ...thread, author };
        })
        .filter((thread): thread is ThreadWithAuthor => thread !== null),
      total,
    };
  }
}
