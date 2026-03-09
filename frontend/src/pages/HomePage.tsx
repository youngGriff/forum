import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getCategories } from '../api/threads.api';

export const HomePage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Home</h1>
      <p className="mt-2 text-white/70">Select a category to view threads.</p>

      {isLoading ? (
        <p className="mt-6 text-white/50">Loading categories...</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {data?.data.map((category) => (
            <Link
              key={category.id}
              to={`/c/${category.slug}`}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/40 hover:bg-white/[0.05]"
            >
              <h2 className="text-lg font-medium text-white">{category.name}</h2>
              <p className="mt-2 text-sm text-white/60">{category.description}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
