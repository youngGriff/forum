import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getCategories } from '../../api/threads.api';
import { authStore } from '../../store/authStore';

export const Sidebar = () => {
  const user = authStore((s) => s.user);
  const isAdmin = authStore((s) => s.isAdmin);
  const moderatorCategoryIds = authStore((s) => s.moderatorCategoryIds);
  const canModerate = Boolean(isAdmin) || moderatorCategoryIds.length > 0;
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <aside className="hidden w-64 border-r border-white/10 p-4 md:block">
      <nav className="flex flex-col gap-2 text-sm text-white/70">
        <Link to="/">Home</Link>
        {user && isAdmin && (
          <>
            <Link to="/admin/categories" className="text-cyan-200/90">
              Admin: Categories
            </Link>
          </>
        )}
        {user && canModerate && (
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
