import { Navigate, Outlet } from 'react-router-dom';
import { useIsAuthenticated } from '../../store/useIsAuthenticated';
import { useModerationAccess } from '../../store/useModerationAccess';

export const ModeratorRoute = () => {
  const isAuthenticated = useIsAuthenticated();
  const { canModerate } = useModerationAccess();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!canModerate) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};
