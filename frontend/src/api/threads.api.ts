import { api } from './client';
import { Category, PaginatedResponse, ThreadSummary } from './types';

export const getCategories = async () => {
  const { data } = await api.get<{ data: Category[] }>('/categories');
  return data;
};

export const getThreadsByCategory = async (slug: string, page = 1) => {
  const { data } = await api.get<
    PaginatedResponse<ThreadSummary[], { total: number; page: number; limit: number; category: Category }>
  >(`/categories/${slug}/threads`, {
    params: { page, limit: 20 },
  });
  return data;
};

export const createThread = async (input: { title: string; categoryId: string }) => {
  const { data } = await api.post<{ data: ThreadSummary }>('/threads', input);
  return data;
};
