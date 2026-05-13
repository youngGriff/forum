import { api } from './client';
import {
  ComposerImageUploadResponse,
  PostItem,
  ReactionSummary,
  ReactionType,
  Report,
  ThreadPageResponse,
} from './types';

export const getThread = async (threadId: string, page = 1) => {
  const { data } = await api.get<ThreadPageResponse>(`threads/${threadId}`, {
    params: { page, limit: 20 },
  });
  return data;
};

export const createPost = async (threadId: string, content: string, quoteIds: string[] = []) => {
  const { data } = await api.post<{ data: PostItem }>(`threads/${threadId}/posts`, {
    content,
    quoteIds,
  });
  return data;
};

export const deletePost = async (postId: string, reason?: string) => {
  const { data } = await api.delete<{ data: { deleted: boolean } }>(`posts/${postId}`, {
    params: reason ? { reason } : undefined,
  });
  return data;
};

export const updatePost = async (postId: string, content: string, quoteIds: string[] = []) => {
  const { data } = await api.patch<{ data: PostItem }>(`posts/${postId}`, {
    content,
    quoteIds,
  });
  return data;
};

export const reportPost = async (postId: string, reason: string) => {
  const { data } = await api.post<{ data: Report }>(`posts/${postId}/report`, { reason });
  return data;
};

export const uploadComposerImage = async (file: File) => {
  const formData = new FormData();
  formData.append('image', file);

  const { data } = await api.post<ComposerImageUploadResponse>('uploads/images', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data;
};

export const savePost = async (postId: string) => {
  const { data } = await api.post<{ data: { saved: boolean } }>(`posts/${postId}/save`);
  return data;
};

export const unsavePost = async (postId: string) => {
  const { data } = await api.delete<{ data: { saved: boolean } }>(`posts/${postId}/save`);
  return data;
};

export const reactToPost = async (postId: string, type: ReactionType) => {
  const { data } = await api.post<{ data: ReactionSummary }>(`posts/${postId}/reactions`, { type });
  return data;
};

export const removeReaction = async (postId: string) => {
  const { data } = await api.delete<{ data: ReactionSummary }>(`posts/${postId}/reactions`);
  return data;
};
