import { api } from './client';
import {
  Category,
  ForumHomeResponse,
  PaginatedResponse,
  PostSearchResponse,
  ThreadSearchResponse,
  ThreadSummary,
} from './types';

export const getForumHome = async () => {
  const { data } = await api.get<ForumHomeResponse>('home');
  return data;
};

export const getCategories = async () => {
  const { data } = await api.get<{ data: Category[] }>('categories');
  return data;
};

export const createCategory = async (input: {
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
}) => {
  const { data } = await api.post<{ data: Category }>('categories', input);
  return data;
};

export const updateCategory = async (
  id: string,
  input: Partial<{
    name: string;
    slug: string;
    description: string;
    displayOrder: number;
  }>,
) => {
  const { data } = await api.patch<{ data: Category }>(`categories/${id}`, input);
  return data;
};

export const getThreadsByCategory = async (slug: string, page = 1) => {
  const { data } = await api.get<
    {
      data: {
        category: Category;
        items: ThreadSummary[];
        pagination: {
          total: number;
          page: number;
          limit: number;
        };
      };
      meta: Record<string, never>;
    }
  >(`categories/${slug}/threads`, {
    params: { page, limit: 20 },
  });
  return data;
};

export const searchThreads = async (input: {
  query?: string;
  categoryId?: string;
  authorUsername?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
}) => {
  const { data } = await api.get<ThreadSearchResponse>('search/threads', {
    params: {
      ...(input.query ? { query: input.query } : {}),
      ...(input.categoryId ? { categoryId: input.categoryId } : {}),
      ...(input.authorUsername ? { authorUsername: input.authorUsername } : {}),
      ...(input.dateFrom ? { dateFrom: input.dateFrom } : {}),
      ...(input.dateTo ? { dateTo: input.dateTo } : {}),
      page: input.page ?? 1,
      limit: 20,
    },
  });
  return data;
};

export const searchPosts = async (input: {
  query?: string;
  categoryId?: string;
  authorUsername?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
}) => {
  const { data } = await api.get<PostSearchResponse>('search/posts', {
    params: {
      ...(input.query ? { query: input.query } : {}),
      ...(input.categoryId ? { categoryId: input.categoryId } : {}),
      ...(input.authorUsername ? { authorUsername: input.authorUsername } : {}),
      ...(input.dateFrom ? { dateFrom: input.dateFrom } : {}),
      ...(input.dateTo ? { dateTo: input.dateTo } : {}),
      page: input.page ?? 1,
      limit: 20,
    },
  });
  return data;
};

export const createThread = async (input: { title: string; content: string; categoryId: string }) => {
  const { data } = await api.post<{ data: ThreadSummary }>('threads', input);
  return data;
};

export const deleteThread = async (threadId: string) => {
  const { data } = await api.delete<{ data: { deleted: boolean } }>(`threads/${threadId}`);
  return data;
};

export const subscribeToThread = async (threadId: string) => {
  const { data } = await api.post<{ data: { subscribed: true } }>(`threads/${threadId}/subscribe`);
  return data;
};

export const unsubscribeFromThread = async (threadId: string) => {
  const { data } = await api.delete<{ data: { subscribed: false } }>(
    `threads/${threadId}/subscribe`,
  );
  return data;
};
