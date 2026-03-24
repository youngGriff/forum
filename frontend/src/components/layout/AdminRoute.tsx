import { Navigate, Outlet } from 'react-router-dom';
import { authStore } from '../../store/authStore';

export const AdminRoute = () => {
  const user = authStore((s) => s.user);
  const isAdmin = authStore((s) => s.permissions.isAdmin);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};
