import { api } from './client';
import { PostItem, ThreadPageResponse } from './types';

export const getThread = async (threadId: string, page = 1) => {
  const { data } = await api.get<ThreadPageResponse>(`threads/${threadId}`, {
    params: { page, limit: 20 },
  });
  return data;
};

export const createPost = async (threadId: string, content: string) => {
  const { data } = await api.post<{ data: PostItem }>(`threads/${threadId}/posts`, { content });
  return data;
};
