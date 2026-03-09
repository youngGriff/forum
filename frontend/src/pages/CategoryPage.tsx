import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { createThread, getThreadsByCategory } from '../api/threads.api';
import { authStore } from '../store/authStore';
import { queryKeys } from '../lib/queryKeys';

export const CategoryPage = () => {
  const { slug } = useParams();
  const [title, setTitle] = useState('');
  const user = authStore((state) => state.user);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.threads.byCategory(slug ?? '', 1),
    queryFn: () => getThreadsByCategory(slug ?? '', 1),
    enabled: Boolean(slug),
  });
  const createThreadMutation = useMutation({
    mutationFn: createThread,
    onSuccess: async () => {
      setTitle('');
      await queryClient.invalidateQueries({
        queryKey: queryKeys.threads.byCategory(slug ?? '', 1),
      });
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">
        {data?.meta.category.name ?? `Category: ${slug}`}
      </h1>
      <p className="mt-2 text-white/70">
        {data?.meta.category.description ?? 'Threads will appear here.'}
      </p>

      {user && data?.meta.category ? (
        <form
          className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) return;
            createThreadMutation.mutate({
              title: title.trim(),
              categoryId: data.meta.category.id,
            });
          }}
        >
          <label className="text-sm text-white/75" htmlFor="thread-title">
            New thread
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="thread-title"
              className="flex-1 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Thread title"
            />
            <button
              type="submit"
              disabled={createThreadMutation.isPending}
              className="rounded-lg bg-cyan-300 px-4 py-2 font-medium text-[#071018] disabled:opacity-60"
            >
              Create
            </button>
          </div>
        </form>
      ) : null}

      {isLoading ? <p className="mt-6 text-white/50">Loading threads...</p> : null}

      <div className="mt-6 space-y-3">
        {data?.data.map((thread) => (
          <Link
            key={thread.id}
            to={`/t/${thread.id}`}
            className="block rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/40 hover:bg-white/[0.05]"
          >
            <div className="flex items-center gap-2">
              {thread.isPinned ? (
                <span className="rounded-full bg-cyan-400/15 px-2 py-1 text-xs text-cyan-200">
                  Pinned
                </span>
              ) : null}
              {thread.isLocked ? (
                <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-200">
                  Locked
                </span>
              ) : null}
            </div>
            <h2 className="mt-3 text-lg font-medium text-white">{thread.title}</h2>
            <p className="mt-2 text-sm text-white/60">
              By {thread.author.username} · {thread.viewCount} views
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
};
