import { describe, expect, it, vi } from 'vitest';
import { GetReportsUseCase } from '../GetReportsUseCase';
import { ForbiddenError } from '../../errors';

describe('GetReportsUseCase', () => {
  it('throws ForbiddenError when requester is not admin/moderator', async () => {
    const uc = new GetReportsUseCase(
      { findByStatus: vi.fn(), findByStatusForCategoryIds: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', status: 'open', pagination: { page: 1, limit: 20 } }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('returns reports when requester is admin', async () => {
    const findByStatus = vi.fn().mockResolvedValue({ reports: [], total: 0 });
    const uc = new GetReportsUseCase(
      { findByStatus, findByStatusForCategoryIds: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    const res = await uc.execute({ requesterId: 'u1', status: 'open', pagination: { page: 1, limit: 20 } });
    expect(res.total).toBe(0);
    expect(findByStatus).toHaveBeenCalledWith('open', { page: 1, limit: 20 });
  });

  it('returns reports when requester is moderator of some categories', async () => {
    const findByStatusForCategoryIds = vi.fn().mockResolvedValue({ reports: [], total: 0 });
    const uc = new GetReportsUseCase(
      { findByStatus: vi.fn(), findByStatusForCategoryIds } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'cat-1' }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await uc.execute({ requesterId: 'u1', status: 'open', pagination: { page: 1, limit: 20 } });
    expect(findByStatusForCategoryIds).toHaveBeenCalledWith('open', ['cat-1'], { page: 1, limit: 20 });
  });
});
