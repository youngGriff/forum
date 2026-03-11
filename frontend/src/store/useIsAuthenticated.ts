import { authStore } from './authStore';

export const useIsAuthenticated = () => {
  return authStore((s) => Boolean(s.user));
};

