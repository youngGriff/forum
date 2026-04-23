import { describe, expect, it, vi } from 'vitest';
import { GetReportsUseCase } from '../reports/query/GetReportsUseCase';
import { ForbiddenError } from '../../errors';

describe('GetReportsUseCase', () => {
  it('throws ForbiddenError when requester is not admin/moderator', async () => {
    const uc = new GetReportsUseCase(
      { findListByStatus: vi.fn(), findListByStatusForCategoryIds: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', status: 'open', pagination: { page: 1, limit: 20 } }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('returns reports when requester is admin', async () => {
    const findListByStatus = vi.fn().mockResolvedValue({
      items: [],
      pagination: { totalLength: 0, currentLength: 0, offset: 0 },
    });
    const uc = new GetReportsUseCase(
      { findListByStatus, findListByStatusForCategoryIds: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    const res = await uc.execute({
      requesterId: 'u1',
      status: 'open',
      pagination: { page: 1, limit: 20 },
    });
    expect(res.pagination.totalLength).toBe(0);
    expect(findListByStatus).toHaveBeenCalledWith('open', { page: 1, limit: 20 }, undefined);
  });

  it('returns reports when requester is moderator of some categories', async () => {
    const findListByStatusForCategoryIds = vi.fn().mockResolvedValue({ reports: [], total: 0 });
    const uc = new GetReportsUseCase(
      { findListByStatus: vi.fn(), findListByStatusForCategoryIds } as any,
      {
        findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'cat-1' }]),
      } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await uc.execute({ requesterId: 'u1', status: 'open', pagination: { page: 1, limit: 20 } });
    expect(findListByStatusForCategoryIds).toHaveBeenCalledWith('open', ['cat-1'], {
      page: 1,
      limit: 20,
    });
  });
});
