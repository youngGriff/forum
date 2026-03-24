import { authStore } from './authStore';

export const useIsAdmin = () => {
  return authStore((s) => s.permissions.isAdmin);
};
