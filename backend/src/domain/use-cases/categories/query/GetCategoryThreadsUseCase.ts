import { NotFoundError } from '../../../errors';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { Pagination, PaginatedResult } from '../../../types/Pagination';
import { ThreadWithAuthor } from '../../../types/ThreadWithAuthor';

export class GetCategoryThreadsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly userRepository: IUserRepository,
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(
    slug: string,
    pagination: Pagination,
    requesterId?: string | null,
  ): Promise<{
    category: {
      id: string;
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
      isMuted: boolean;
    };
    threads: PaginatedResult<ThreadWithAuthor>;
  }> {
    const category = await this.categoryRepository.findBySlug(slug);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const result = await this.threadRepository.findByCategory(category.id, pagination);
    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set(result.items.map((thread) => thread.authorId))),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));

    const isMuted = requesterId
      ? await this.notificationPreferencesRepository.isCategoryMuted(requesterId, category.id)
      : false;

    return {
      category: {
        ...category,
        isMuted,
      },
      threads: {
        items: result.items
          .map((thread) => {
            const author = authorMap.get(thread.authorId);
            if (!author) {
              return null;
            }

            return { ...thread, author };
          })
          .filter((thread): thread is ThreadWithAuthor => thread !== null),
        pagination: result.pagination,
      },
    };
  }
}
