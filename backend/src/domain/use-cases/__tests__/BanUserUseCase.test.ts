import { describe, expect, it, vi } from 'vitest';
import { BanUserUseCase } from '../moderation/command/BanUserUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';

describe('BanUserUseCase', () => {
  const auditRepo = { create: vi.fn().mockResolvedValue(undefined) } as any;
  const notificationService = { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any;

  it('throws ForbiddenError when requester is not admin', async () => {
    const uc = new BanUserUseCase(
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
      { create: vi.fn() } as any,
      { revokeAllForUser: vi.fn() } as any,
      auditRepo,
      notificationService,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', reason: 'x'.repeat(10), expiresAt: null }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('throws NotFoundError when user does not exist', async () => {
    const uc = new BanUserUseCase(
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
      { create: vi.fn() } as any,
      { revokeAllForUser: vi.fn() } as any,
      auditRepo,
      notificationService,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', reason: 'x'.repeat(10), expiresAt: null }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ForbiddenError when trying to ban an admin', async () => {
    const uc = new BanUserUseCase(
      { findById: vi.fn().mockResolvedValue({ id: 'u1' }) } as any,
      {
        findByUserId: vi
          .fn()
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }])
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }]),
      } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
      { create: vi.fn() } as any,
      { revokeAllForUser: vi.fn() } as any,
      auditRepo,
      notificationService,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', reason: 'x'.repeat(10), expiresAt: null }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('creates ban and revokes refresh tokens', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'b1' });
    const revokeAllForUser = vi.fn().mockResolvedValue(undefined);

    const uc = new BanUserUseCase(
      { findById: vi.fn().mockResolvedValue({ id: 'u1' }) } as any,
      {
        findByUserId: vi
          .fn()
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }])
          .mockResolvedValueOnce([]),
      } as any,
      {
        isAdmin: vi
          .fn()
          .mockImplementation((roles: any[]) => roles.some((r) => r.role === 'admin')),
      } as any,
      { create } as any,
      { revokeAllForUser } as any,
      { create: vi.fn().mockResolvedValue(undefined) } as any,
      { notifyModeration: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'r1', userId: 'u1', reason: 'x'.repeat(10), expiresAt: null });
    expect(create).toHaveBeenCalled();
    expect(revokeAllForUser).toHaveBeenCalledWith('u1');
  });
});
