import { describe, expect, it, vi } from 'vitest';
import { ReportPostUseCase } from '../reports/command/ReportPostUseCase';
import { NotFoundError } from '../../errors';

describe('ReportPostUseCase', () => {
  it('throws NotFoundError when post does not exist', async () => {
    const uc = new ReportPostUseCase(
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { create: vi.fn() } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { findById: vi.fn() } as any,
      { findModeratorIdsForCategory: vi.fn() } as any,
      { notifyReportReceived: vi.fn() } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', postId: 'p1', reason: 'something happened' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('creates a report when post exists', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'r1' });
    const uc = new ReportPostUseCase(
      { findById: vi.fn().mockResolvedValue({ id: 'p1', threadId: 't1' }) } as any,
      { create } as any,
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      { findById: vi.fn().mockResolvedValue({ id: 't1', categoryId: 'c1', title: 'T' }) } as any,
      { findModeratorIdsForCategory: vi.fn().mockResolvedValue([]) } as any,
      { notifyReportReceived: vi.fn().mockResolvedValue(undefined) } as any,
    );

    await uc.execute({ requesterId: 'u1', postId: 'p1', reason: 'something happened' });
    expect(create).toHaveBeenCalledWith({
      reporterId: 'u1',
      postId: 'p1',
      reason: 'something happened',
    });
  });
});
