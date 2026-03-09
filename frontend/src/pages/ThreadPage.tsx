import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { getThread } from '../api/posts.api';
import { queryKeys } from '../lib/queryKeys';

export const ThreadPage = () => {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.posts.byThread(id ?? '', 1),
    queryFn: () => getThread(id ?? '', 1),
    enabled: Boolean(id),
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">{data?.data.thread.title ?? `Thread: ${id}`}</h1>
      <p className="mt-2 text-white/70">
        {data?.data.category.name
          ? `In ${data.data.category.name} · ${data.data.thread.viewCount} views`
          : 'Posts will appear here.'}
      </p>

      {isLoading ? <p className="mt-6 text-white/50">Loading thread...</p> : null}

      <div className="mt-6 space-y-4">
        {data?.data.posts.map((post) => (
          <article key={post.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-sm text-cyan-200">{post.author.username}</p>
            <p className="mt-3 whitespace-pre-wrap text-white/85">{post.content}</p>
          </article>
        ))}
      </div>
    </div>
  );
};
