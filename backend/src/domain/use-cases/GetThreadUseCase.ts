import { NotFoundError } from '../errors';
import { ICategoryRepository } from '../repositories/ICategoryRepository';
import { IPostRepository } from '../repositories/IPostRepository';
import { IThreadRepository } from '../repositories/IThreadRepository';
import { IUserRepository } from '../repositories/IUserRepository';
import { Pagination } from '../types/Pagination';
import { PostWithAuthor } from '../types/PostWithAuthor';
import { ThreadPage } from '../types/ThreadPage';

export class GetThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly postRepository: IPostRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(
    threadId: string,
    pagination: Pagination,
  ): Promise<{ threadPage: ThreadPage; total: number }> {
    const thread = await this.threadRepository.findById(threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    const category = await this.categoryRepository.findById(thread.categoryId);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    await this.threadRepository.incrementViewCount(thread.id);

    const { posts, total } = await this.postRepository.findByThread(thread.id, pagination);
    const authors = await this.userRepository.findPublicByIds(
      Array.from(new Set([thread.authorId, ...posts.map((post) => post.authorId)])),
    );
    const authorMap = new Map(authors.map((author) => [author.id, author]));

    const threadAuthor = authorMap.get(thread.authorId);
    if (!threadAuthor) {
      throw new NotFoundError('Author not found');
    }

    const postItems = posts
      .map((post) => {
        const author = authorMap.get(post.authorId);
        if (!author) {
          return null;
        }

        return { ...post, author };
      })
      .filter((post): post is PostWithAuthor => post !== null);

    return {
      threadPage: {
        thread: {
          ...thread,
          viewCount: thread.viewCount + 1,
          author: threadAuthor,
        },
        category,
        posts: postItems,
      },
      total,
    };
  }
}
