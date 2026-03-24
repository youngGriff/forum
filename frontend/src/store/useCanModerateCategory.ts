import { authStore } from './authStore';
import { useIsAdmin } from './useIsAdmin';

export const useCanModerateCategory = (categoryId: string | null | undefined) => {
  const isAdmin = useIsAdmin();
  const userId = authStore((s) => s.user?.id ?? null);
  const activeBan = authStore((s) => s.activeBan);
  const moderatorCategoryIds = authStore((s) => s.permissions.moderatorCategoryIds);

  return (
    Boolean(userId) &&
    !activeBan &&
    (isAdmin || (categoryId ? moderatorCategoryIds.includes(categoryId) : false))
  );
};
