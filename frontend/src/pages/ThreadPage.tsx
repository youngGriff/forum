import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createPost, deletePost, getThread, reactToPost, removeReaction, reportPost, updatePost } from '../api/posts.api';
import { deleteThread } from '../api/threads.api';
import { lockThread, pinThread, unlockThread, unpinThread } from '../api/moderation.api';
import { queryKeys } from '../lib/queryKeys';
import { authStore } from '../store/authStore';
import { useCanModerateCategory } from '../store/useCanModerateCategory';
import { normalizeApiError } from '../lib/apiErrors';
import { ReactionType } from '../api/types';

export const ThreadPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = authStore((s) => s.user);
  const userId = user?.id ?? null;
  const activeBan = authStore((s) => s.activeBan);
  const isAdmin = authStore((s) => s.permissions.isAdmin);
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.posts.byThread(id ?? '', 1),
    queryFn: () => getThread(id ?? '', 1),
    enabled: Boolean(id),
  });

  const threadLocked = Boolean(data?.data.thread.isLocked);
  const threadPinned = Boolean(data?.data.thread.isPinned);
  const canWrite = Boolean(userId) && !activeBan && !threadLocked;
  const canDeleteThread =
    Boolean(userId) &&
    !activeBan &&
    (Boolean(isAdmin) || data?.data.thread.authorId === userId);
  const canModerateThisCategory = useCanModerateCategory(data?.data.category.id);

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

  const deleteThreadMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return deleteThread(id);
    },
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ['threads'] });
      if (data?.data.category.slug) {
        navigate(`/c/${data.data.category.slug}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setActionError(parsed.message);
    },
  });

  const lockMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return lockThread(id);
    },
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Thread locked.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(data.data.category.slug) });
      }
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  const unlockMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return unlockThread(id);
    },
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Thread unlocked.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(data.data.category.slug) });
      }
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  const pinMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return pinThread(id);
    },
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Thread pinned.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(data.data.category.slug) });
      }
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  const unpinMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return unpinThread(id);
    },
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Thread unpinned.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(data.data.category.slug) });
      }
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  const deletePostMutation = useMutation({
    mutationFn: async (input: { postId: string }) => deletePost(input.postId),
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Post deleted.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setActionError(parsed.message);
    },
  });

  const reportPostMutation = useMutation({
    mutationFn: async (input: { postId: string; reason: string }) => reportPost(input.postId, input.reason),
    onSuccess: async () => {
      setActionError(null);
      setActionNotice('Report sent. Thanks.');
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setActionError(parsed.message);
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: async (input: { postId: string; content: string }) => updatePost(input.postId, input.content),
    onSuccess: async () => {
      setEditError(null);
      setEditingPostId(null);
      setEditContent('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setEditError(parsed.message);
    },
  });

  const reactMutation = useMutation({
    mutationFn: async (input: { postId: string; type: ReactionType }) =>
      reactToPost(input.postId, input.type),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  const removeReactionMutation = useMutation({
    mutationFn: async (postId: string) => removeReaction(postId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => setActionError(normalizeApiError(err).message),
  });

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{data?.data.thread.title ?? `Thread: ${id}`}</h1>
          <p className="mt-2 text-white/70">
            {data?.data.category.name
              ? `In ${data.data.category.name} · ${data.data.thread.viewCount} views`
              : 'Posts will appear here.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {threadPinned ? (
            <span className="rounded-full bg-cyan-400/15 px-2 py-1 text-xs text-cyan-200">Pinned</span>
          ) : null}
          {threadLocked ? (
            <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-200">Locked</span>
          ) : null}

          {canModerateThisCategory ? (
            <>
              <button
                type="button"
                disabled={pinMutation.isPending || unpinMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  if (threadPinned) unpinMutation.mutate();
                  else pinMutation.mutate();
                }}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {threadPinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                disabled={lockMutation.isPending || unlockMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  if (threadLocked) unlockMutation.mutate();
                  else lockMutation.mutate();
                }}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {threadLocked ? 'Unlock' : 'Lock'}
              </button>
            </>
          ) : null}

          {canDeleteThread ? (
            <button
              type="button"
              disabled={deleteThreadMutation.isPending}
              onClick={() => {
                setActionError(null);
                setActionNotice(null);
                if (!confirm('Delete this thread? This cannot be undone.')) return;
                deleteThreadMutation.mutate();
              }}
              className="rounded-lg border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Delete thread
            </button>
          ) : null}
        </div>
      </div>
      {actionError ? <p className="mt-3 text-sm text-red-400">{actionError}</p> : null}
      {actionNotice ? <p className="mt-3 text-sm text-emerald-200/90">{actionNotice}</p> : null}

      {isLoading ? <p className="mt-6 text-white/50">Loading thread...</p> : null}

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-white/70">Reply</p>
          {threadLocked ? <span className="text-xs text-amber-200/90">Thread is locked</span> : null}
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
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-cyan-200">{post.author.username}</p>
              <div className="flex items-center gap-2">
                {userId && !activeBan && post.authorId !== userId ? (
                  <button
                    type="button"
                    disabled={reportPostMutation.isPending}
                    onClick={() => {
                      setActionError(null);
                      setActionNotice(null);
                      const reason = prompt('Why are you reporting this post?');
                      if (!reason) return;
                      reportPostMutation.mutate({ postId: post.id, reason });
                    }}
                    className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-xs font-medium text-white/80 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Report
                  </button>
                ) : null}

                {isAdmin && post.authorId !== userId ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/moderation/users/${post.authorId}/ban`)}
                    className="rounded-md border border-amber-300/20 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-200/90 transition hover:bg-amber-500/15"
                  >
                    Ban
                  </button>
                ) : null}

                {userId && !activeBan && (isAdmin || userId === post.authorId) ? (
                  <button
                    type="button"
                    disabled={deletePostMutation.isPending}
                    onClick={() => {
                      setActionError(null);
                      setActionNotice(null);
                      if (!confirm('Delete this post? This cannot be undone.')) return;
                      deletePostMutation.mutate({ postId: post.id });
                    }}
                    className="rounded-md border border-red-300/25 bg-red-500/10 px-2 py-1 text-xs font-medium text-red-200 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Delete
                  </button>
                ) : null}

                {userId && !activeBan && userId === post.authorId && !threadLocked ? (
                  <button
                    type="button"
                    disabled={updatePostMutation.isPending}
                    onClick={() => {
                      setEditError(null);
                      setEditingPostId(post.id);
                      setEditContent(post.content);
                    }}
                    className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-xs font-medium text-white/80 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Edit
                  </button>
                ) : null}
              </div>
            </div>
            {editingPostId === post.id ? (
              <form
                className="mt-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  setEditError(null);
                  if (!editContent.trim()) {
                    setEditError('Write something first.');
                    return;
                  }
                  updatePostMutation.mutate({ postId: post.id, content: editContent.trim() });
                }}
              >
                <textarea
                  className="min-h-28 w-full resize-y rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30 disabled:opacity-60"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  disabled={updatePostMutation.isPending}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-white/50">{editContent.trim().length}/10000</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(null);
                        setEditContent('');
                        setEditError(null);
                      }}
                      className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updatePostMutation.isPending}
                      className="rounded-lg bg-cyan-300 px-4 py-2 font-medium text-[#071018] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Save
                    </button>
                  </div>
                </div>
                {editError ? <p className="mt-2 text-sm text-red-400">{editError}</p> : null}
              </form>
            ) : (
              <>
                <p className="mt-3 whitespace-pre-wrap text-white/85">{post.content}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/70">
                  {(['like', 'heart', 'fire', 'thinking', 'laugh'] as ReactionType[]).map((type) => {
                    const count = post.reactions?.counts?.[type] ?? 0;
                    const isActive = post.reactions?.userReaction === type;
                    const canReact =
                      Boolean(userId) && !activeBan && post.authorId !== userId;
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={!canReact || reactMutation.isPending || removeReactionMutation.isPending}
                        onClick={() => {
                          if (!canReact) return;
                          if (isActive) {
                            removeReactionMutation.mutate(post.id);
                          } else {
                            reactMutation.mutate({ postId: post.id, type });
                          }
                        }}
                        className={
                          isActive
                            ? 'rounded-full border border-cyan-300/40 bg-cyan-500/20 px-3 py-1 font-medium text-cyan-200'
                            : 'rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-medium text-white/70 hover:bg-white/[0.08]'
                        }
                      >
                        {type} · {count}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
