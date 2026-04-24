import { describe, expect, it, vi } from 'vitest';
import { DeletePostUseCase } from '../posts/command/DeletePostUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';
import { Post } from '../../entities/Post';
import { Thread } from '../../entities/Thread';

describe('DeletePostUseCase', () => {
  const makePost = (overrides: Partial<Post> = {}): Post => ({
    id: 'post-1',
    content: 'hello',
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
    title: 't',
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

  it('throws NotFoundError when post does not exist', async () => {
    const uc = new DeletePostUseCase(
      { findById: vi.fn().mockResolvedValue(null), softDelete: vi.fn() } as any,
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { canDeletePost: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
      { publishPostDeleted: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'user-1', postId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws NotFoundError when thread does not exist', async () => {
    const post = makePost();
    const uc = new DeletePostUseCase(
      { findById: vi.fn().mockResolvedValue(post), softDelete: vi.fn() } as any,
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { findByUserId: vi.fn() } as any,
      { canDeletePost: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
      { publishPostDeleted: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'user-1', postId: post.id })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('allows author to delete without role checks', async () => {
    const post = makePost({ authorId: 'user-1' });
    const thread = makeThread({ id: post.threadId });
    const softDelete = vi.fn().mockResolvedValue(undefined);
    const findByUserId = vi.fn();

    const uc = new DeletePostUseCase(
      { findById: vi.fn().mockResolvedValue(post), softDelete } as any,
      { findById: vi.fn().mockResolvedValue(thread) } as any,
      { findByUserId } as any,
      { canDeletePost: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
      { publishPostDeleted: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'user-1', postId: post.id, reason: 'spam' });

    expect(findByUserId).not.toHaveBeenCalled();
    expect(softDelete).toHaveBeenCalledWith(post.id, 'user-1', 'spam');
  });

  it('throws ForbiddenError when not author and cannot moderate', async () => {
    const post = makePost({ authorId: 'author-1' });
    const thread = makeThread({ id: post.threadId, categoryId: 'cat-1' });
    const canDeletePost = vi.fn().mockReturnValue(false);

    const uc = new DeletePostUseCase(
      { findById: vi.fn().mockResolvedValue(post), softDelete: vi.fn() } as any,
      { findById: vi.fn().mockResolvedValue(thread) } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canDeletePost } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
      { publishPostDeleted: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'user-2', postId: post.id })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('allows moderator/admin to delete when permitted', async () => {
    const post = makePost({ authorId: 'author-1' });
    const thread = makeThread({ id: post.threadId, categoryId: 'cat-1' });
    const softDelete = vi.fn().mockResolvedValue(undefined);

    const uc = new DeletePostUseCase(
      { findById: vi.fn().mockResolvedValue(post), softDelete } as any,
      { findById: vi.fn().mockResolvedValue(thread) } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canDeletePost: vi.fn().mockReturnValue(true) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
      { publishPostDeleted: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'user-2', postId: post.id });
    expect(softDelete).toHaveBeenCalledWith(post.id, 'user-2', null);
  });
});
