import { describe, expect, it, vi } from 'vitest';
import { DismissReportUseCase } from '../DismissReportUseCase';
import { ForbiddenError, NotFoundError, ValidationError } from '../../errors';

describe('DismissReportUseCase', () => {
  it('throws ForbiddenError when requester is not admin', async () => {
    const uc = new DismissReportUseCase(
      { findById: vi.fn(), dismiss: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('throws NotFoundError when report does not exist', async () => {
    const uc = new DismissReportUseCase(
      { findById: vi.fn().mockResolvedValue(null), dismiss: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ValidationError when report is not open', async () => {
    const uc = new DismissReportUseCase(
      { findById: vi.fn().mockResolvedValue({ status: 'dismissed' }), dismiss: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('dismisses open report', async () => {
    const dismiss = vi.fn().mockResolvedValue(undefined);
    const uc = new DismissReportUseCase(
      { findById: vi.fn().mockResolvedValue({ status: 'open' }), dismiss } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' });
    expect(dismiss).toHaveBeenCalledWith('r1', 'u1', 'ok');
  });
});

