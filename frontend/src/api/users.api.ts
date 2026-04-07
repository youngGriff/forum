import { api } from './client';
import { MentionSuggestionResponse, PublicUserProfileResponse } from './types';

export const getPublicUserProfile = async (username: string) => {
  const { data } = await api.get<PublicUserProfileResponse>(`users/${username}`);
  return data;
};

export const getMentionSuggestions = async (query: string, limit = 5) => {
  const { data } = await api.get<MentionSuggestionResponse>('users/suggest', {
    params: { query, limit },
  });
  return data;
};
