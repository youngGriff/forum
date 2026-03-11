import { Navigate, Outlet } from 'react-router-dom';
import { authStore } from '../../store/authStore';

export const ModeratorRoute = () => {
  const user = authStore((s) => s.user);
  const isAdmin = authStore((s) => s.isAdmin);
  const moderatorCategoryIds = authStore((s) => s.moderatorCategoryIds);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin && moderatorCategoryIds.length === 0) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};
