import { describe, expect, it, vi } from 'vitest';
import { DismissReportUseCase } from '../reports/command/DismissReportUseCase';
import { ForbiddenError, NotFoundError, ValidationError } from '../../errors';

const context = (status: 'open' | 'resolved' | 'dismissed' = 'open') => ({
  report: { id: 'r1', reporterId: 'rep-1', status },
  category: { id: 'cat-1', name: 'Cat', slug: 'cat' },
  thread: { id: 't1', title: 'Thread' },
  post: { id: 'p1' },
});

describe('DismissReportUseCase', () => {
  it('throws ForbiddenError when requester is not allowed', async () => {
    const uc = new DismissReportUseCase(
      { findByIdWithContext: vi.fn().mockResolvedValue(context('open')), dismiss: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(false) } as any,
      { create: vi.fn() } as any,
      { notifyReportResolved: vi.fn() } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('throws NotFoundError when report does not exist', async () => {
    const uc = new DismissReportUseCase(
      { findByIdWithContext: vi.fn().mockResolvedValue(null), dismiss: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(true) } as any,
      { create: vi.fn() } as any,
      { notifyReportResolved: vi.fn() } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ValidationError when report is not open', async () => {
    const uc = new DismissReportUseCase(
      {
        findByIdWithContext: vi.fn().mockResolvedValue(context('dismissed')),
        dismiss: vi.fn(),
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(true) } as any,
      { create: vi.fn() } as any,
      { notifyReportResolved: vi.fn() } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('dismisses open report', async () => {
    const dismiss = vi.fn().mockResolvedValue(undefined);
    const uc = new DismissReportUseCase(
      { findByIdWithContext: vi.fn().mockResolvedValue(context('open')), dismiss } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(true) } as any,
      { create: vi.fn() } as any,
      { notifyReportResolved: vi.fn() } as any,
    );

    await uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' });
    expect(dismiss).toHaveBeenCalledWith('r1', 'u1', 'ok');
  });
});
