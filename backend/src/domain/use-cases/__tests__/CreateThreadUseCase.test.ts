import { describe, expect, it, vi } from 'vitest';
import { CreateThreadUseCase } from '../threads/command/CreateThreadUseCase';
import { NotFoundError } from '../../errors';
import { IUnitOfWork } from '../../IUnitOfWork';
import { Thread } from '../../entities/Thread';
import { IUserRepository } from '../../repositories/IUserRepository';
import { IBanRepository } from '../../repositories/IBanRepository';

describe('CreateThreadUseCase', () => {
  const makeUserRepository = () =>
    ({
      findPublicByIds: vi.fn(),
    }) as Pick<IUserRepository, 'findPublicByIds'> as IUserRepository;

  const makeBanRepository = () =>
    ({
      assertCanWrite: vi.fn().mockResolvedValue(undefined),
    }) as Pick<IBanRepository, 'assertCanWrite'> as IBanRepository;

  const makeThread = (overrides: Partial<Thread> = {}): Thread => ({
    id: 'thread-1',
    title: 'New thread',
    categoryId: 'cat-1',
    authorId: 'user-1',
    isPinned: false,
    isLocked: false,
    viewCount: 0,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  it('throws when category does not exist', async () => {
    const uow = {
      categoryRepository: { findById: vi.fn().mockResolvedValue(null) },
      threadRepository: { create: vi.fn() },
      postRepository: { create: vi.fn() },
      threadSubscriptionRepository: { subscribe: vi.fn() },
      run: async (work: (inner: IUnitOfWork) => Promise<unknown>) => work(uow as unknown as IUnitOfWork),
    } as unknown as IUnitOfWork;

    const useCase = new CreateThreadUseCase(
      uow,
      makeUserRepository(),
      makeBanRepository(),
    );

    await expect(
      useCase.execute({
        title: 'New thread',
        content: 'First post',
        categoryId: 'missing',
        authorId: 'user-1',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('creates thread, first post, and auto-subscription in one unit of work', async () => {
    const createdThread = makeThread();
    const createThread = vi.fn().mockResolvedValue(createdThread);
    const createPost = vi.fn().mockResolvedValue({
      id: 'post-1',
      content: 'First post',
      threadId: createdThread.id,
      authorId: 'user-1',
      quoteIds: [],
      deletedAt: null,
      deletedBy: null,
      deleteReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const subscribe = vi.fn().mockResolvedValue(undefined);
    const author = { id: 'user-1', username: 'alice', avatarUrl: null };

    const uow = {
      categoryRepository: { findById: vi.fn().mockResolvedValue({ id: 'cat-1' }) },
      threadRepository: { create: createThread },
      postRepository: { create: createPost },
      threadSubscriptionRepository: { subscribe },
      run: async (work: (inner: IUnitOfWork) => Promise<unknown>) => work(uow as unknown as IUnitOfWork),
    } as unknown as IUnitOfWork;

    const useCase = new CreateThreadUseCase(
      uow,
      {
        ...makeUserRepository(),
        findPublicByIds: vi.fn().mockResolvedValue([author]),
      } as IUserRepository,
      makeBanRepository(),
    );

    const result = await useCase.execute({
      title: 'New thread',
      content: 'First post',
      categoryId: 'cat-1',
      authorId: 'user-1',
    });

    expect(createThread).toHaveBeenCalledWith({
      title: 'New thread',
      categoryId: 'cat-1',
      authorId: 'user-1',
      isPinned: false,
      isLocked: false,
      viewCount: 0,
      deletedAt: null,
      deletedBy: null,
    });
    expect(createPost).toHaveBeenCalledWith({
      content: 'First post',
      threadId: createdThread.id,
      authorId: 'user-1',
      quoteIds: [],
      deletedAt: null,
      deletedBy: null,
      deleteReason: null,
    });
    expect(subscribe).toHaveBeenCalledWith('user-1', createdThread.id);
    expect(result).toEqual({
      ...createdThread,
      author,
    });
  });
});
