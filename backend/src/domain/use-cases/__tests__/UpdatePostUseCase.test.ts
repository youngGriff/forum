import { describe, expect, it, vi } from 'vitest';
import { UpdatePostUseCase } from '../posts/command/UpdatePostUseCase';
import { ApplicationError } from '../../ApplicationError';
import { Post } from '../../entities/Post';
import { Thread } from '../../entities/Thread';
import { PublicUser } from '../../entities/User';

describe('UpdatePostUseCase', () => {
  const makePost = (overrides: Partial<Post> = {}): Post => ({
    id: 'post-1',
    content: 'original',
    threadId: 'thread-1',
    authorId: 'user-1',
    quoteIds: [],
    deletedAt: null,
    deletedBy: null,
    deleteReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const makeThread = (overrides: Partial<Thread> = {}): Thread => ({
    id: 'thread-1',
    title: 'Thread',
    categoryId: 'cat-1',
    authorId: 'user-9',
    isPinned: false,
    isLocked: false,
    viewCount: 0,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const author: PublicUser = { id: 'user-1', username: 'alice', avatarUrl: null };

  it('rejects quoted posts from another thread', async () => {
    const post = makePost();
    const foreignQuote = makePost({ id: 'foreign', threadId: 'thread-2', authorId: 'user-2' });
    const useCase = new UpdatePostUseCase(
      {
        findById: vi.fn().mockResolvedValue(post),
        findByIds: vi.fn().mockResolvedValue([foreignQuote]),
        update: vi.fn(),
      } as any,
      { findById: vi.fn() } as any,
      { findPublicByIds: vi.fn(), findPublicByUsernames: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyMentions: vi.fn(), notifyQuote: vi.fn() } as any,
      { send: vi.fn() } as any,
    );

    await expect(
      useCase.execute({
        requesterId: post.authorId,
        postId: post.id,
        content: 'updated',
        quoteIds: [foreignQuote.id],
      }),
    ).rejects.toMatchObject({
      code: ApplicationError.QUOTED_POST_NOT_IN_THREAD,
    });
  });

  it('notifies only newly quoted authors on edit', async () => {
    const post = makePost({ quoteIds: ['old-quote'] });
    const oldQuoted = makePost({ id: 'old-quote', authorId: 'quoted-old' });
    const newQuotedSameAuthor = makePost({ id: 'new-quote-a', authorId: 'quoted-new' });
    const newQuotedDuplicateAuthor = makePost({ id: 'new-quote-b', authorId: 'quoted-new' });
    const thread = makeThread({ id: post.threadId });
    const notifyQuote = vi.fn().mockResolvedValue(undefined);

    const useCase = new UpdatePostUseCase(
      {
        findById: vi.fn().mockResolvedValue(post),
        findByIds: vi
          .fn()
          .mockResolvedValueOnce([newQuotedSameAuthor, newQuotedDuplicateAuthor])
          .mockResolvedValueOnce([oldQuoted]),
        update: vi.fn().mockResolvedValue(undefined),
      } as any,
      { findById: vi.fn().mockResolvedValue(thread) } as any,
      {
        findPublicByIds: vi.fn().mockResolvedValue([author]),
        findPublicByUsernames: vi.fn().mockResolvedValue([]),
      } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyMentions: vi.fn().mockResolvedValue(undefined), notifyQuote } as any,
      { send: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await useCase.execute({
      requesterId: post.authorId,
      postId: post.id,
      content: 'updated',
      quoteIds: ['new-quote-a', 'new-quote-b'],
    });

    expect(notifyQuote).toHaveBeenCalledTimes(1);
    expect(notifyQuote).toHaveBeenCalledWith({
      recipientId: 'quoted-new',
      quotedById: post.authorId,
      quotedByUsername: author.username,
      postId: 'new-quote-a',
      threadId: post.threadId,
      categoryId: thread.categoryId,
      threadTitle: thread.title,
    });
  });
});
