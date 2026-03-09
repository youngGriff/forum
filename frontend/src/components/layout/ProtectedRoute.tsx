import { Navigate, Outlet } from 'react-router-dom';
import { authStore } from '../../store/authStore';

export const ProtectedRoute = () => {
  const user = authStore((s) => s.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
};
