import { describe, expect, it, vi } from 'vitest';
import { LockThreadUseCase } from '../threads/command/LockThreadUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';

describe('LockThreadUseCase', () => {
  it('throws NotFoundError when thread does not exist', async () => {
    const uc = new LockThreadUseCase(
      { findById: vi.fn().mockResolvedValue(null), update: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { canLockThread: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyThreadSubscribers: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadLocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws ForbiddenError when requester cannot lock', async () => {
    const uc = new LockThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isLocked: false }),
        update: vi.fn(),
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canLockThread: vi.fn().mockReturnValue(false) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyThreadSubscribers: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadLocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('locks thread when allowed', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const uc = new LockThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isLocked: false }),
        update,
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'c1' }]) } as any,
      { canLockThread: vi.fn().mockReturnValue(true) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyThreadSubscribers: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadLocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    const res = await uc.execute({ requesterId: 'u1', threadId: 't1' });
    expect(res.isLocked).toBe(true);
    expect(update).toHaveBeenCalled();
  });
});
