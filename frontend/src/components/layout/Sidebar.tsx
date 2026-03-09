import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getCategories } from '../../api/threads.api';

export const Sidebar = () => {
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <aside className="hidden w-64 border-r border-white/10 p-4 md:block">
      <nav className="flex flex-col gap-2 text-sm text-white/70">
        <Link to="/">Home</Link>
        {data?.data.map((category) => (
          <Link key={category.id} to={`/c/${category.slug}`}>
            {category.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
};
