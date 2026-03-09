import { NotFoundError } from '../errors';
import { ThreadWithAuthor } from '../types/ThreadWithAuthor';
import { IBanRepository } from '../repositories/IBanRepository';
import { ICategoryRepository } from '../repositories/ICategoryRepository';
import { IThreadRepository } from '../repositories/IThreadRepository';
import { IUserRepository } from '../repositories/IUserRepository';

export type CreateThreadInput = {
  title: string;
  categoryId: string;
  authorId: string;
};

export class CreateThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly categoryRepository: ICategoryRepository,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: CreateThreadInput): Promise<ThreadWithAuthor> {
    await this.banRepository.assertCanWrite(input.authorId);

    const category = await this.categoryRepository.findById(input.categoryId);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const thread = await this.threadRepository.create({
      title: input.title,
      categoryId: input.categoryId,
      authorId: input.authorId,
      isPinned: false,
      isLocked: false,
      viewCount: 0,
      deletedAt: null,
      deletedBy: null,
    });

    const [author] = await this.userRepository.findPublicByIds([input.authorId]);
    if (!author) {
      throw new NotFoundError('Author not found');
    }

    return {
      ...thread,
      author,
    };
  }
}
