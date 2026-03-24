import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getCategories } from '../../api/threads.api';
import { useIsAdmin } from '../../store/useIsAdmin';
import { useIsAuthenticated } from '../../store/useIsAuthenticated';
import { useModerationAccess } from '../../store/useModerationAccess';

export const Sidebar = () => {
  const isAuthenticated = useIsAuthenticated();
  const isAdmin = useIsAdmin();
  const { canModerate } = useModerationAccess();
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <aside className="hidden w-64 border-r border-white/10 p-4 md:block">
      <nav className="flex flex-col gap-2 text-sm text-white/70">
        <Link to="/">Home</Link>
        {isAuthenticated ? <Link to="/account">Account</Link> : null}
        {isAuthenticated && isAdmin && (
          <>
            <Link to="/admin/categories" className="text-cyan-200/90">
              Admin: Categories
            </Link>
            <Link to="/admin/roles" className="text-cyan-200/90">
              Admin: Roles
            </Link>
          </>
        )}
        {isAuthenticated && canModerate && (
          <Link to="/moderation/reports" className="text-cyan-200/90">
            Moderation: Reports
          </Link>
        )}
        {data?.data.map((category) => (
          <Link key={category.id} to={`/c/${category.slug}`}>
            {category.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
};
