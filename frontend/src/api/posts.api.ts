import { api } from './client';
import { PostItem, Report, ThreadPageResponse } from './types';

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

export const deletePost = async (postId: string, reason?: string) => {
  const { data } = await api.delete<{ data: { deleted: boolean } }>(`posts/${postId}`, {
    params: reason ? { reason } : undefined,
  });
  return data;
};

export const reportPost = async (postId: string, reason: string) => {
  const { data } = await api.post<{ data: Report }>(`posts/${postId}/report`, { reason });
  return data;
};
