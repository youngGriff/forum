import { authStore } from './authStore';
import { useIsAdmin } from './useIsAdmin';
import { useIsAuthenticated } from './useIsAuthenticated';

export const useModerationAccess = () => {
  const isAuthenticated = useIsAuthenticated();
  const isAdmin = useIsAdmin();
  const { user, moderatorCategoryIds } = authStore((s) => ({
    user: s.user,
    moderatorCategoryIds: s.moderatorCategoryIds,
  }));

  const canModerate = isAdmin || moderatorCategoryIds.length > 0;

  return { user, isAdmin, moderatorCategoryIds, isAuthenticated, canModerate };
};
