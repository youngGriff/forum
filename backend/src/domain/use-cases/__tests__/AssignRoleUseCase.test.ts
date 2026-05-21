import { describe, expect, it, vi } from 'vitest';
import { AssignRoleUseCase } from '../roles/command/AssignRoleUseCase';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../errors';

describe('AssignRoleUseCase', () => {
  const auditRepo = { create: vi.fn().mockResolvedValue(undefined) } as any;

  it('rejects non-admin requester', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(false) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'admin' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects member role', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'member' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects admin with category', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'admin', categoryId: 'c1' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects moderator without category', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects when user not found', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'admin', categoryId: null }]) } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'admin' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('rejects duplicate role', async () => {
    const uc = new AssignRoleUseCase(
      { findById: vi.fn().mockResolvedValue({ id: 'u1' }) } as any,
      {
        findByUserId: vi
          .fn()
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }])
          .mockResolvedValueOnce([{ role: 'moderator', categoryId: 'c1' }]),
      } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      auditRepo,
    );

    await expect(
      uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator', categoryId: 'c1' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('assigns moderator role', async () => {
    const assignRole = vi.fn().mockResolvedValue({ id: 'role1' });
    const createAudit = vi.fn().mockResolvedValue(undefined);
    const uc = new AssignRoleUseCase(
      { findById: vi.fn().mockResolvedValue({ id: 'u1' }) } as any,
      {
        findByUserId: vi
          .fn()
          .mockResolvedValueOnce([{ role: 'admin', categoryId: null }])
          .mockResolvedValueOnce([]),
        assignRole,
      } as any,
      { canAssignModerator: vi.fn().mockReturnValue(true) } as any,
      { create: createAudit } as any,
    );

    await uc.execute({ requesterId: 'r1', userId: 'u1', role: 'moderator', categoryId: 'c1' });
    expect(assignRole).toHaveBeenCalledWith('u1', 'moderator', 'c1');
    expect(createAudit).toHaveBeenCalled();
  });
});
