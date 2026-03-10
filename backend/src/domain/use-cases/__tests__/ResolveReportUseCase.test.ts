import { describe, expect, it, vi } from 'vitest';
import { ResolveReportUseCase } from '../ResolveReportUseCase';
import { ForbiddenError, NotFoundError, ValidationError } from '../../errors';

describe('ResolveReportUseCase', () => {
  it('throws ForbiddenError when requester is not admin', async () => {
    const uc = new ResolveReportUseCase(
      { findById: vi.fn(), resolve: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isAdmin: vi.fn().mockReturnValue(false) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('throws NotFoundError when report does not exist', async () => {
    const uc = new ResolveReportUseCase(
      { findById: vi.fn().mockResolvedValue(null), resolve: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ValidationError when report is not open', async () => {
    const uc = new ResolveReportUseCase(
      { findById: vi.fn().mockResolvedValue({ status: 'resolved' }), resolve: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await expect(
      uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('resolves open report', async () => {
    const resolve = vi.fn().mockResolvedValue(undefined);
    const uc = new ResolveReportUseCase(
      { findById: vi.fn().mockResolvedValue({ status: 'open' }), resolve } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { isAdmin: vi.fn().mockReturnValue(true) } as any,
    );

    await uc.execute({ requesterId: 'u1', reportId: 'r1', note: 'ok' });
    expect(resolve).toHaveBeenCalledWith('r1', 'u1', 'ok');
  });
});

