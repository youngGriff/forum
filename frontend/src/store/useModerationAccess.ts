import { authStore } from './authStore';
import { useIsAdmin } from './useIsAdmin';

export const useModerationAccess = () => {
  const isAdmin = useIsAdmin();
  const moderatorCategoryIds = authStore((s) => s.moderatorCategoryIds);

  const canModerate = isAdmin || moderatorCategoryIds.length > 0;

  return { canModerate };
};
