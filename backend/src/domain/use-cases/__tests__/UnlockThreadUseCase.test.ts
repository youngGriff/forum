import { describe, expect, it, vi } from 'vitest';
import { UnlockThreadUseCase } from '../threads/command/UnlockThreadUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';

describe('UnlockThreadUseCase', () => {
  it('throws NotFoundError when thread does not exist', async () => {
    const uc = new UnlockThreadUseCase(
      { findById: vi.fn().mockResolvedValue(null), update: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { canLockThread: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadUnlocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws ForbiddenError when requester cannot unlock', async () => {
    const uc = new UnlockThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isLocked: true }),
        update: vi.fn(),
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canLockThread: vi.fn().mockReturnValue(false) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadUnlocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('unlocks thread when allowed', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const uc = new UnlockThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isLocked: true }),
        update,
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'c1' }]) } as any,
      { canLockThread: vi.fn().mockReturnValue(true) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadUnlocked: vi.fn().mockResolvedValue(undefined) } as any,
    );

    const res = await uc.execute({ requesterId: 'u1', threadId: 't1' });
    expect(res.isLocked).toBe(false);
    expect(update).toHaveBeenCalled();
  });
});
