import { describe, expect, it, vi } from 'vitest';
import { SearchThreadsUseCase } from '../threads/query/SearchThreadsUseCase';

describe('SearchThreadsUseCase', () => {
  it('resolves author username and forwards author/date filters to the repository', async () => {
    const searchByTitle = vi.fn().mockResolvedValue({
      items: [],
      pagination: { totalLength: 0, currentLength: 0, offset: 0 },
    });
    const useCase = new SearchThreadsUseCase(
      {
        findAll: vi.fn().mockResolvedValue([{ id: 'cat-1', name: 'Dev', slug: 'dev' }]),
      } as any,
      { searchByTitle } as any,
      {
        findByUsername: vi.fn().mockResolvedValue({ id: 'user-1', username: 'alice' }),
        findPublicByIds: vi.fn().mockResolvedValue([]),
      } as any,
    );

    await useCase.execute({
      query: 'hooks',
      authorUsername: 'alice',
      categoryId: 'cat-1',
      dateFrom: '2026-04-01',
      dateTo: '2026-04-14',
      pagination: { page: 1, limit: 20 },
    });

    expect(searchByTitle).toHaveBeenCalledWith(
      expect.objectContaining({
        query: 'hooks',
        authorId: 'user-1',
        categoryId: 'cat-1',
        dateFrom: new Date('2026-04-01T00:00:00.000Z'),
        dateTo: new Date('2026-04-14T23:59:59.999Z'),
      }),
    );
  });

  it('returns no results when author username does not exist', async () => {
    const searchByTitle = vi.fn();
    const useCase = new SearchThreadsUseCase(
      {
        findAll: vi.fn().mockResolvedValue([]),
      } as any,
      { searchByTitle } as any,
      {
        findByUsername: vi.fn().mockResolvedValue(null),
        findPublicByIds: vi.fn(),
      } as any,
    );

    const result = await useCase.execute({
      authorUsername: 'missing-user',
      pagination: { page: 1, limit: 20 },
    });

    expect(result.threads.pagination.totalLength).toBe(0);
    expect(result.threads.items).toEqual([]);
    expect(searchByTitle).not.toHaveBeenCalled();
  });
});
