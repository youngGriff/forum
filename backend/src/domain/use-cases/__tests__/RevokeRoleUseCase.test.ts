import { describe, expect, it, vi } from 'vitest';
import { RevokeRoleUseCase } from '../roles/command/RevokeRoleUseCase';
import { ForbiddenError, NotFoundError, ValidationError } from '../../errors';

describe('RevokeRoleUseCase', () => {
  const auditRepo = { create: vi.fn().mockResolvedValue(undefined) } as any;

  it('rejects non-admin requester', async () => {
    const uc = new RevokeRoleUseCase(
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(false) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'admin' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects member role', async () => {
    const uc = new RevokeRoleUseCase(
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'member' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects moderator without category', async () => {
    const uc = new RevokeRoleUseCase(
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects if role not found', async () => {
    const uc = new RevokeRoleUseCase(
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator', categoryId: 'c1' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('revokes role', async () => {
    const revokeRole = vi.fn().mockResolvedValue(undefined);
    const createAudit = vi.fn().mockResolvedValue(undefined);
    const uc = new RevokeRoleUseCase(
      {
        findByUserId: vi
          .fn()
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }])
          .mockResolvedValueOnce([{ role: 'moderator', categoryId: 'c1' }]),
        revokeRole,
      } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      { create: createAudit } as any,
    );

    await uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator', categoryId: 'c1' });
    expect(revokeRole).toHaveBeenCalledWith('u1', 'moderator', 'c1');
    expect(createAudit).toHaveBeenCalled();
  });
});
