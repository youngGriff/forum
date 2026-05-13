import { describe, expect, it, vi } from 'vitest';
import { CreatePostUseCase } from '../posts/command/CreatePostUseCase';
import { ApplicationError } from '../../ApplicationError';
import { Post } from '../../entities/Post';
import { Thread } from '../../entities/Thread';
import { PublicUser } from '../../entities/User';
import { IUnitOfWork } from '../../IUnitOfWork';

describe('CreatePostUseCase', () => {
  const makeThread = (overrides: Partial<Thread> = {}): Thread => ({
    id: 'thread-1',
    title: 'Thread',
    categoryId: 'cat-1',
    authorId: 'author-1',
    isPinned: false,
    isLocked: false,
    viewCount: 0,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const makePost = (overrides: Partial<Post> = {}): Post => ({
    id: 'post-1',
    content: 'quoted',
    threadId: 'thread-1',
    authorId: 'quoted-user-1',
    quoteIds: [],
    deletedAt: null,
    deletedBy: null,
    deleteReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const author: PublicUser = { id: 'author-1', username: 'alice', avatarUrl: null };

  it('rejects quote ids from another thread', async () => {
    const foreignQuote = makePost({ threadId: 'thread-2' });
    const thread = makeThread();
    const uow = {
      threadRepository: {
        findById: vi.fn().mockResolvedValue(thread),
        update: vi.fn().mockResolvedValue(undefined),
      },
      postRepository: {
        findByIds: vi.fn().mockResolvedValue([foreignQuote]),
        create: vi.fn(),
      },
      threadSubscriptionRepository: { subscribe: vi.fn().mockResolvedValue(undefined) },
      run: async (work: (inner: IUnitOfWork) => Promise<unknown>) =>
        work(uow as unknown as IUnitOfWork),
    } as unknown as IUnitOfWork;

    const useCase = new CreatePostUseCase(
      uow,
      {
        findPublicByIds: vi.fn().mockResolvedValue([author]),
        findPublicByUsernames: vi.fn().mockResolvedValue([]),
      } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      {
        notifyThreadSubscribers: vi.fn().mockResolvedValue(undefined),
        notifyMentions: vi.fn().mockResolvedValue(undefined),
        notifyQuote: vi.fn().mockResolvedValue(undefined),
      } as any,
      { send: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(
      useCase.execute({
        threadId: thread.id,
        authorId: author.id,
        content: 'hello',
        quoteIds: [foreignQuote.id],
      }),
    ).rejects.toMatchObject({
      code: ApplicationError.QUOTED_POST_NOT_IN_THREAD,
    });
  });

  it('notifies unique quoted authors and skips self-quotes', async () => {
    const thread = makeThread();
    const quotedA = makePost({ id: 'post-a', authorId: 'quoted-user-1' });
    const quotedB = makePost({ id: 'post-b', authorId: 'quoted-user-1' });
    const selfQuoted = makePost({ id: 'post-self', authorId: author.id });
    const createdPost = makePost({
      id: 'new-post',
      authorId: author.id,
      content: 'reply',
      quoteIds: ['post-a', 'post-b', 'post-self'],
    });
    const create = vi.fn().mockResolvedValue(createdPost);
    const notifyQuote = vi.fn().mockResolvedValue(undefined);

    const uow = {
      threadRepository: {
        findById: vi.fn().mockResolvedValue(thread),
        update: vi.fn().mockResolvedValue(undefined),
      },
      postRepository: {
        findByIds: vi.fn().mockResolvedValue([quotedA, quotedB, selfQuoted]),
        create,
      },
      threadSubscriptionRepository: { subscribe: vi.fn().mockResolvedValue(undefined) },
      run: async (work: (inner: IUnitOfWork) => Promise<unknown>) =>
        work(uow as unknown as IUnitOfWork),
    } as unknown as IUnitOfWork;

    const useCase = new CreatePostUseCase(
      uow,
      {
        findPublicByIds: vi.fn().mockResolvedValue([author]),
        findPublicByUsernames: vi.fn().mockResolvedValue([]),
      } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      {
        notifyThreadSubscribers: vi.fn().mockResolvedValue(undefined),
        notifyMentions: vi.fn().mockResolvedValue(undefined),
        notifyQuote,
      } as any,
      { send: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await useCase.execute({
      threadId: thread.id,
      authorId: author.id,
      content: 'reply',
      quoteIds: ['post-a', 'post-b', 'post-self'],
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        quoteIds: ['post-a', 'post-b', 'post-self'],
      }),
    );
    expect(notifyQuote).toHaveBeenCalledTimes(1);
    expect(notifyQuote).toHaveBeenCalledWith({
      recipientId: 'quoted-user-1',
      quotedById: author.id,
      quotedByUsername: author.username,
      postId: 'post-a',
      threadId: thread.id,
      categoryId: thread.categoryId,
      threadTitle: thread.title,
    });
  });
});
