import { Navigate, Outlet } from 'react-router-dom';
import { authStore } from '../../store/authStore';

export const ModeratorRoute = () => {
  const user = authStore((s) => s.user);
  const isAdmin = authStore((s) => s.isAdmin);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  // MVP: moderation UI is admin-only until we expose moderator scopes to the frontend.
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};
