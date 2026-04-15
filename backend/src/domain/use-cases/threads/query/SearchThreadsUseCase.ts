import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { Pagination } from '../../../types/Pagination';
import { ThreadSearchResult } from '../../../types/ThreadSearchResult';
import { buildSearchDateRange } from '../../../utils/buildSearchDateRange';

export class SearchThreadsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(input: {
    query?: string;
    categoryId?: string;
    authorUsername?: string;
    dateFrom?: string;
    dateTo?: string;
    pagination: Pagination;
  }): Promise<{
    threads: ThreadSearchResult[];
    total: number;
    category: { id: string; name: string; slug: string } | null;
    author: { id: string; username: string } | null;
  }> {
    const normalizedQuery = input.query?.trim() ?? '';
    const normalizedAuthorUsername = input.authorUsername?.trim() ?? '';
    const categories = await this.categoryRepository.findAll();
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const selectedCategory = input.categoryId ? (categoryMap.get(input.categoryId) ?? null) : null;
    const selectedAuthor = normalizedAuthorUsername
      ? await this.userRepository.findByUsername(normalizedAuthorUsername)
      : null;

    if (normalizedAuthorUsername && !selectedAuthor) {
      return {
        threads: [],
        total: 0,
        category: selectedCategory
          ? {
              id: selectedCategory.id,
              name: selectedCategory.name,
              slug: selectedCategory.slug,
            }
          : null,
        author: null,
      };
    }

    const dateRange = buildSearchDateRange({
      dateFrom: input.dateFrom,
      dateTo: input.dateTo,
    });

    const { threads, total } = await this.threadRepository.searchByTitle({
      query: normalizedQuery || undefined,
      categoryId: input.categoryId,
      authorId: selectedAuthor?.id,
      dateFrom: dateRange.dateFrom,
      dateTo: dateRange.dateTo,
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
      author: selectedAuthor
        ? {
            id: selectedAuthor.id,
            username: selectedAuthor.username,
          }
        : null,
    };
  }
}
