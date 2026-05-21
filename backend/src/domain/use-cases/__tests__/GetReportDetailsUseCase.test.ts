import { describe, expect, it, vi } from 'vitest';
import { GetReportDetailsUseCase } from '../reports/query/GetReportDetailsUseCase';
import { ForbiddenError, NotFoundError } from '../../errors';

const details = {
  report: { reporterId: 'u2', resolvedBy: null },
  category: { id: 'c1', name: 'C', slug: 'c' },
  thread: { id: 't1', title: 'T', deletedAt: null, deletedBy: null },
  post: {
    id: 'p1',
    authorId: 'u3',
    content: 'hi',
    deletedAt: null,
    deletedBy: null,
    deleteReason: null,
  },
  notes: [],
  duplicates: [],
};

describe('GetReportDetailsUseCase', () => {
  it('throws NotFoundError when report does not exist', async () => {
    const uc = new GetReportDetailsUseCase(
      { findByIdWithContext: vi.fn().mockResolvedValue(null) } as any,
      { findPublicByIds: vi.fn() } as any,
      { findByUserId: vi.fn() } as any,
      { isModeratorOf: vi.fn() } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', reportId: 'r1' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws ForbiddenError when requester cannot moderate report category', async () => {
    const uc = new GetReportDetailsUseCase(
      { findByIdWithContext: vi.fn().mockResolvedValue(details) } as any,
      { findPublicByIds: vi.fn() } as any,
      { findByUserId: vi.fn().mockResolvedValue([]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(false) } as any,
    );

    await expect(uc.execute({ requesterId: 'u1', reportId: 'r1' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('returns details with public users', async () => {
    const uc = new GetReportDetailsUseCase(
      {
        findByIdWithContext: vi
          .fn()
          .mockResolvedValue({ ...details, report: { reporterId: 'u2', resolvedBy: 'u4' } }),
      } as any,
      {
        findPublicByIds: vi.fn().mockResolvedValue([
          { id: 'u2', username: 'reporter', avatarUrl: null },
          { id: 'u3', username: 'author', avatarUrl: null },
          { id: 'u4', username: 'mod', avatarUrl: null },
        ]),
      } as any,
      { findByUserId: vi.fn().mockResolvedValue([{ role: 'moderator', categoryId: 'c1' }]) } as any,
      { isModeratorOf: vi.fn().mockReturnValue(true) } as any,
    );

    const res = await uc.execute({ requesterId: 'u1', reportId: 'r1' });
    expect(res.users.reporter?.username).toBe('reporter');
    expect(res.users.postAuthor?.username).toBe('author');
    expect(res.users.resolvedBy?.username).toBe('mod');
  });
});
