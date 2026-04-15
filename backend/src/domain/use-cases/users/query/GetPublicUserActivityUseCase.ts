import { NotFoundError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { Pagination } from '../../../types/Pagination';
import { PublicUserActivity, PublicUserActivityType } from '../../../types/PublicUserActivity';

export class GetPublicUserActivityUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly postRepository: IPostRepository,
  ) {}

  async execute(input: {
    username: string;
    type: PublicUserActivityType;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<PublicUserActivity> {
    const user = await this.userRepository.findByUsername(input.username);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const [threadCategories, postCategories] = await Promise.all([
      this.threadRepository.findAuthorCategories(user.id),
      this.postRepository.findAuthorCategories(user.id),
    ]);

    const categories = Array.from(
      new Map([...threadCategories, ...postCategories].map((category) => [category.id, category])).values(),
    ).sort((left, right) => left.name.localeCompare(right.name));

    if (input.type === 'threads') {
      const { threads, total } = await this.threadRepository.findPaginatedByAuthor({
        authorId: user.id,
        categoryId: input.categoryId,
        pagination: input.pagination,
      });

      return {
        user: {
          id: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt,
        },
        type: input.type,
        categories,
        items: threads,
        pagination: {
          ...input.pagination,
          total,
        },
      };
    }

    const { posts, total } = await this.postRepository.findPaginatedByAuthor({
      authorId: user.id,
      categoryId: input.categoryId,
      pagination: input.pagination,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      type: input.type,
      categories,
      items: posts,
      pagination: {
        ...input.pagination,
        total,
      },
    };
  }
}
