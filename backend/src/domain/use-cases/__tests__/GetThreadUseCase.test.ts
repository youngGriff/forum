import { describe, expect, it, vi } from 'vitest';
import { GetThreadUseCase } from '../threads/query/GetThreadUseCase';
import { Thread } from '../../entities/Thread';
import { Post } from '../../entities/Post';
import { Category } from '../../entities/Category';

describe('GetThreadUseCase', () => {
  const makeThread = (overrides: Partial<Thread> = {}): Thread => ({
    id: 'thread-1',
    title: 'Thread',
    categoryId: 'cat-1',
    authorId: 'user-1',
    isPinned: false,
    isLocked: false,
    viewCount: 10,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const makePost = (overrides: Partial<Post> = {}): Post => ({
    id: 'post-1',
    content: 'reply',
    threadId: 'thread-1',
    authorId: 'user-2',
    quoteIds: [],
    deletedAt: null,
    deletedBy: null,
    deleteReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const makeCategory = (overrides: Partial<Category> = {}): Category => ({
    id: 'cat-1',
    name: 'General',
    slug: 'general',
    description: 'General discussion',
    displayOrder: 0,
    createdAt: new Date(),
    ...overrides,
  });

  it('hydrates linked quotes with author usernames', async () => {
    const thread = makeThread();
    const quotedPost = makePost({
      id: 'quote-1',
      content: 'Original quoted content',
      authorId: 'user-3',
    });
    const replyPost = makePost({
      id: 'reply-1',
      authorId: 'user-2',
      quoteIds: ['quote-1'],
    });

    const useCase = new GetThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue(thread),
        incrementViewCount: vi.fn().mockResolvedValue(undefined),
      } as any,
      {
        findByThread: vi.fn().mockResolvedValue({
          items: [replyPost],
          pagination: { totalLength: 1, currentLength: 1, offset: 0 },
        }),
        findByIds: vi.fn().mockResolvedValue([quotedPost]),
      } as any,
      { findById: vi.fn().mockResolvedValue(makeCategory()) } as any,
      {
        findPublicByIds: vi
          .fn()
          .mockResolvedValueOnce([
            { id: 'user-1', username: 'thread-author', avatarUrl: null },
            { id: 'user-2', username: 'reply-author', avatarUrl: null },
          ])
          .mockResolvedValueOnce([{ id: 'user-3', username: 'quoted-author', avatarUrl: null }]),
      } as any,
      { getSummaryMany: vi.fn().mockResolvedValue(new Map()) } as any,
      { isSubscribed: vi.fn().mockResolvedValue(false) } as any,
      { findSavedPostIds: vi.fn().mockResolvedValue([]) } as any,
      { isThreadMuted: vi.fn().mockResolvedValue(false) } as any,
    );

    const result = await useCase.execute(thread.id, { page: 1, limit: 20 }, null);

    expect(result.posts[0]?.quotes).toEqual([
      {
        id: 'quote-1',
        authorId: 'user-3',
        authorUsername: 'quoted-author',
        content: 'Original quoted content',
      },
    ]);
  });
});
