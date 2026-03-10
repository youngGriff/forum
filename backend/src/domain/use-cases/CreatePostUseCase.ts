import { NotFoundError, ValidationError } from '../errors';
import { ApplicationError } from '../ApplicationError.ts';
import { IUnitOfWork } from '../IUnitOfWork';
import { IBanRepository } from '../repositories/IBanRepository';
import { IUserRepository } from '../repositories/IUserRepository';
import { PostWithAuthor } from '../types/PostWithAuthor';

export type CreatePostInput = {
  threadId: string;
  authorId: string;
  content: string;
};

export class CreatePostUseCase {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
  ) {}

  async execute(input: CreatePostInput): Promise<PostWithAuthor> {
    await this.banRepository.assertCanWrite(input.authorId);

    const post = await this.uow.run(async (tx) => {
      const thread = await tx.threadRepository.findById(input.threadId);
      if (!thread) {
        throw new NotFoundError('Thread not found');
      }
      if (thread.isLocked) {
        throw new ValidationError(ApplicationError.THREAD_LOCKED, 'Thread is locked');
      }

      const created = await tx.postRepository.create({
        content: input.content,
        threadId: input.threadId,
        authorId: input.authorId,
        quoteIds: [],
        deletedAt: null,
        deletedBy: null,
        deleteReason: null,
      });

      // Auto-subscribe author to the thread (idempotent).
      await tx.threadSubscriptionRepository.subscribe(input.authorId, input.threadId);

      // Bump thread activity for listing order.
      await tx.threadRepository.update(thread);

      return created;
    });

    const [author] = await this.userRepository.findPublicByIds([input.authorId]);
    if (!author) {
      throw new NotFoundError('Author not found');
    }

    return {
      ...post,
      author,
    };
  }
}

