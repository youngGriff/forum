import { api } from './client';
import { PublicUserProfileResponse } from './types';

export const getPublicUserProfile = async (username: string) => {
  const { data } = await api.get<PublicUserProfileResponse>(`users/${username}`);
  return data;
};
