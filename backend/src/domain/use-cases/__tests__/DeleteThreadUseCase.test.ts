import { describe, expect, it, vi } from 'vitest';
import { DeleteThreadUseCase } from '../threads/command/DeleteThreadUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';
import { Thread } from '../../entities/Thread';

describe('DeleteThreadUseCase', () => {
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

  it('throws NotFoundError when thread does not exist', async () => {
    const uc = new DeleteThreadUseCase(
      { findById: vi.fn().mockResolvedValue(null), softDelete: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { isModeratorOf: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'user-1', threadId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('allows author to delete without role checks', async () => {
    const thread = makeThread({ authorId: 'user-1' });
    const softDelete = vi.fn().mockResolvedValue(undefined);
    const findByUserId = vi.fn();

    const uc = new DeleteThreadUseCase(
      { findById: vi.fn().mockResolvedValue(thread), softDelete } as any,
      { findByUserId } as any,
      { isModeratorOf: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'user-1', threadId: thread.id });

    expect(findByUserId).not.toHaveBeenCalled();
    expect(softDelete).toHaveBeenCalledWith(thread.id, 'user-1');
  });

  it('throws ForbiddenError when not author and not moderator/admin', async () => {
    const thread = makeThread({ authorId: 'author-1', categoryId: 'cat-1' });
    const isModeratorOf = vi.fn().mockReturnValue(false);

    const uc = new DeleteThreadUseCase(
      { findById: vi.fn().mockResolvedValue(thread), softDelete: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isModeratorOf } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'user-2', threadId: thread.id })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('allows moderator/admin to delete when permitted', async () => {
    const thread = makeThread({ authorId: 'author-1', categoryId: 'cat-1' });
    const softDelete = vi.fn().mockResolvedValue(undefined);
    const isModeratorOf = vi.fn().mockReturnValue(true);

    const uc = new DeleteThreadUseCase(
      { findById: vi.fn().mockResolvedValue(thread), softDelete } as any,
      {
        findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'cat-1' }]),
      } as any,
      { isModeratorOf } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'user-2', threadId: thread.id });
    expect(softDelete).toHaveBeenCalledWith(thread.id, 'user-2');
  });
});
