import { describe, expect, it, vi } from 'vitest';
import { PinThreadUseCase } from '../threads/command/PinThreadUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';

describe('PinThreadUseCase', () => {
  it('throws NotFoundError when thread does not exist', async () => {
    const uc = new PinThreadUseCase(
      { findById: vi.fn().mockResolvedValue(null), update: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { canPinThread: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadPinned: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws ForbiddenError when requester cannot pin', async () => {
    const uc = new PinThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isPinned: false }),
        update: vi.fn(),
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canPinThread: vi.fn().mockReturnValue(false) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadPinned: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', threadId: 't1' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('pins thread when allowed', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const uc = new PinThreadUseCase(
      {
        findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', isPinned: false }),
        update,
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'c1' }]) } as any,
      { canPinThread: vi.fn().mockReturnValue(true) } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { publishThreadPinned: vi.fn().mockResolvedValue(undefined) } as any,
    );

    const res = await uc.execute({ requesterId: 'u1', threadId: 't1' });
    expect(res.isPinned).toBe(true);
    expect(update).toHaveBeenCalled();
  });
});
