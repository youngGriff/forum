import { Navigate, Outlet } from 'react-router-dom';
import { authStore } from '../../store/authStore';
import { useIsAdmin } from '../../store/useIsAdmin';
import { useIsAuthenticated } from '../../store/useIsAuthenticated';

export const ModeratorRoute = () => {
  const isAuthenticated = useIsAuthenticated();
  const isAdmin = useIsAdmin();
  const moderatorCategoryIds = authStore((s) => s.moderatorCategoryIds);
  const canModerate = isAdmin || moderatorCategoryIds.length > 0;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!canModerate) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};
