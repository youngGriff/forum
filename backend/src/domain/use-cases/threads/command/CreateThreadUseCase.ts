import { NotFoundError } from '../../../errors';
import { ThreadWithAuthor } from '../../../types/ThreadWithAuthor';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUnitOfWork } from '../../../IUnitOfWork';

export type CreateThreadInput = {
  title: string;
  content: string;
  categoryId: string;
  authorId: string;
};

export class CreateThreadUseCase {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: CreateThreadInput): Promise<ThreadWithAuthor> {
    await this.banRepository.assertCanWrite(input.authorId);

    const thread = await this.uow.run(async (tx) => {
      const category = await tx.categoryRepository.findById(input.categoryId);
      if (!category) {
        throw new NotFoundError('Category not found');
      }

      const created = await tx.threadRepository.create({
        title: input.title,
        categoryId: input.categoryId,
        authorId: input.authorId,
        isPinned: false,
        isLocked: false,
        viewCount: 0,
        deletedAt: null,
        deletedBy: null,
      });

      await tx.postRepository.create({
        content: input.content,
        threadId: created.id,
        authorId: input.authorId,
        quoteIds: [],
        deletedAt: null,
        deletedBy: null,
        deleteReason: null,
      });

      await tx.threadSubscriptionRepository.subscribe(input.authorId, created.id);
      return created;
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
