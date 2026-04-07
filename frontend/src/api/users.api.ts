import { api } from './client';
import {
  MentionSuggestionResponse,
  PublicUserActivityResponse,
  PublicUserActivityType,
  PublicUserProfileResponse,
} from './types';

export const getPublicUserProfile = async (username: string) => {
  const { data } = await api.get<PublicUserProfileResponse>(`users/${username}`);
  return data;
};

export const getPublicUserActivity = async (input: {
  username: string;
  type: PublicUserActivityType;
  categoryId?: string;
  page?: number;
}) => {
  const { data } = await api.get<PublicUserActivityResponse>(`users/${input.username}/activity`, {
    params: {
      type: input.type,
      ...(input.categoryId ? { categoryId: input.categoryId } : {}),
      page: input.page ?? 1,
      limit: 10,
    },
  });
  return data;
};

export const getMentionSuggestions = async (query: string, limit = 5) => {
  const { data } = await api.get<MentionSuggestionResponse>('users/suggest', {
    params: { query, limit },
  });
  return data;
};
