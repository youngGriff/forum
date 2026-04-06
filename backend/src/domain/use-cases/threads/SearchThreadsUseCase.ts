import { ICategoryRepository } from '../../repositories/ICategoryRepository';
import { IThreadRepository } from '../../repositories/IThreadRepository';
import { IUserRepository } from '../../repositories/IUserRepository';
import { Pagination } from '../../types/Pagination';
import { ThreadSearchResult } from '../../types/ThreadSearchResult';

export class SearchThreadsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(input: {
    query: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<{
    threads: ThreadSearchResult[];
    total: number;
    category: { id: string; name: string; slug: string } | null;
  }> {
    const normalizedQuery = input.query.trim();
    const categories = await this.categoryRepository.findAll();
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const selectedCategory = input.categoryId ? (categoryMap.get(input.categoryId) ?? null) : null;

    const { threads, total } = await this.threadRepository.searchByTitle({
      query: normalizedQuery,
      categoryId: input.categoryId,
      pagination: input.pagination,
    });

    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set(threads.map((thread) => thread.authorId))),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));

    return {
      threads: threads
        .map((thread) => {
          const author = authorMap.get(thread.authorId);
          const category = categoryMap.get(thread.categoryId);

          if (!author || !category) {
            return null;
          }

          return {
            ...thread,
            author,
            category: {
              id: category.id,
              name: category.name,
              slug: category.slug,
            },
          };
        })
        .filter((thread): thread is ThreadSearchResult => thread !== null),
      total,
      category: selectedCategory
        ? {
            id: selectedCategory.id,
            name: selectedCategory.name,
            slug: selectedCategory.slug,
          }
        : null,
    };
  }
}
