import { ICategoryRepository } from '../../repositories/ICategoryRepository';
import { IPostRepository } from '../../repositories/IPostRepository';
import { IUserRepository } from '../../repositories/IUserRepository';
import { Pagination } from '../../types/Pagination';
import { PostSearchMatch } from '../../types/PostSearchMatch';

export class SearchPostsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly postRepository: IPostRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(input: {
    query: string;
    categoryId?: string;
    pagination: Pagination;
  }): Promise<{
    posts: PostSearchMatch[];
    total: number;
    category: { id: string; name: string; slug: string } | null;
  }> {
    const normalizedQuery = input.query.trim();
    const categories = await this.categoryRepository.findAll();
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const selectedCategory = input.categoryId ? (categoryMap.get(input.categoryId) ?? null) : null;

    const { posts, total } = await this.postRepository.searchByContent({
      query: normalizedQuery,
      categoryId: input.categoryId,
      pagination: input.pagination,
    });

    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set(posts.map((post) => post.authorId))),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));

    return {
      posts: posts
        .map((post) => {
          const author = authorMap.get(post.authorId);

          if (!author) {
            return null;
          }

          return {
            ...post,
            author,
          };
        })
        .filter((post): post is PostSearchMatch => post !== null),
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
