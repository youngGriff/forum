import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { createPost, getThread } from '../api/posts.api';
import { queryKeys } from '../lib/queryKeys';
import { authStore } from '../store/authStore';
import { normalizeApiError } from '../lib/apiErrors';

export const ThreadPage = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const user = authStore((s) => s.user);
  const activeBan = authStore((s) => s.activeBan);
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.posts.byThread(id ?? '', 1),
    queryFn: () => getThread(id ?? '', 1),
    enabled: Boolean(id),
  });

  const threadLocked = Boolean(data?.data.thread.isLocked);
  const canWrite = Boolean(user) && !activeBan && !threadLocked;

  const banMessage = useMemo(() => {
    if (!activeBan) return null;
    const until = activeBan.expiresAt ? ` until ${new Date(activeBan.expiresAt).toLocaleString()}` : '';
    return `You are banned${until}. Reason: ${activeBan.reason}`;
  }, [activeBan]);

  const createPostMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return createPost(id, content.trim());
    },
    onSuccess: async () => {
      setContent('');
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setFormError(parsed.message);
    },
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

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-white/70">Reply</p>
          {threadLocked ? (
            <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-200">
              Locked
            </span>
          ) : null}
        </div>

        {!user ? (
          <p className="mt-3 text-sm text-white/60">Sign in to reply.</p>
        ) : activeBan ? (
          <p className="mt-3 text-sm text-red-300">{banMessage}</p>
        ) : (
          <form
            className="mt-3"
            onSubmit={(event) => {
              event.preventDefault();
              setFormError(null);
              if (!content.trim()) {
                setFormError('Write something first.');
                return;
              }
              if (!canWrite) return;
              createPostMutation.mutate();
            }}
          >
            <textarea
              className="min-h-28 w-full resize-y rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30 disabled:opacity-60"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your reply..."
              disabled={!canWrite || createPostMutation.isPending}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-white/50">{content.trim().length}/10000</p>
              <button
                type="submit"
                disabled={!canWrite || createPostMutation.isPending}
                className="rounded-lg bg-cyan-300 px-4 py-2 font-medium text-[#071018] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Post reply
              </button>
            </div>
            {formError ? <p className="mt-2 text-sm text-red-400">{formError}</p> : null}
          </form>
        )}
      </div>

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
