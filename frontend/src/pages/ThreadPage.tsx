import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createPost, deletePost, getThread, reportPost, updatePost } from '../api/posts.api';
import { deleteThread } from '../api/threads.api';
import { lockThread, pinThread, unlockThread, unpinThread } from '../api/moderation.api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import { queryKeys } from '../lib/queryKeys';
import { authStore } from '../store/authStore';
import { useCanModerateCategory } from '../store/useCanModerateCategory';
import { normalizeApiError } from '../lib/apiErrors';
import { usePostReaction } from '../hooks/usePostReaction';
import { useThreadSubscription } from '../hooks/useThreadSubscription';
import { PostReactions } from '../components/post/PostReactions';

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
  const [deleteThreadOpen, setDeleteThreadOpen] = useState(false);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportReasonError, setReportReasonError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.posts.byThread(id ?? '', 1),
    queryFn: () => getThread(id ?? '', 1),
    enabled: Boolean(id),
  });

  const threadLocked = Boolean(data?.data.thread.isLocked);
  const threadPinned = Boolean(data?.data.thread.isPinned);
  const isSubscribed = Boolean(data?.data.thread.isSubscribed);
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

  const toggleReactionMutation = usePostReaction(id, (message) => setActionError(message));
  const toggleSubscriptionMutation = useThreadSubscription(id, (message) =>
    setActionError(message),
  );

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
              <Button
                type="button"
                variant="secondary"
                disabled={pinMutation.isPending || unpinMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  if (threadPinned) unpinMutation.mutate();
                  else pinMutation.mutate();
                }}
              >
                {threadPinned ? 'Unpin' : 'Pin'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={lockMutation.isPending || unlockMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  if (threadLocked) unlockMutation.mutate();
                  else lockMutation.mutate();
                }}
              >
                {threadLocked ? 'Unlock' : 'Lock'}
              </Button>
            </>
          ) : null}

          {canDeleteThread ? (
            <AlertDialog open={deleteThreadOpen} onOpenChange={setDeleteThreadOpen}>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={deleteThreadMutation.isPending}
                  onClick={() => {
                    setActionError(null);
                    setActionNotice(null);
                  }}
                >
                  Delete thread
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this thread?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action soft-deletes the thread and cannot be undone from the UI.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel asChild>
                    <Button variant="secondary">Cancel</Button>
                  </AlertDialogCancel>
                  <AlertDialogAction asChild>
                    <Button
                      variant="destructive"
                      disabled={deleteThreadMutation.isPending}
                      onClick={() => {
                        deleteThreadMutation.mutate(undefined, {
                          onSuccess: () => setDeleteThreadOpen(false),
                        });
                      }}
                    >
                      Delete thread
                    </Button>
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </div>
      {actionError ? <p className="mt-3 text-sm text-red-400">{actionError}</p> : null}
      {actionNotice ? <p className="mt-3 text-sm text-emerald-200/90">{actionNotice}</p> : null}

      {user ? (
        <section
          className={
            isSubscribed
              ? 'mt-6 rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-5'
              : 'mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5'
          }
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
                Thread follow
              </p>
              <h2 className="mt-2 text-lg font-semibold text-white">
                {isSubscribed ? 'You follow this thread' : 'Stay in the loop'}
              </h2>
              <p className="mt-2 text-sm text-white/65">
                {isSubscribed
                  ? 'New replies and thread lock events from this discussion will show up in your notifications.'
                  : 'Follow this thread to keep it in your subscriptions list and get notified about updates.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant={isSubscribed ? 'default' : 'secondary'}
                disabled={toggleSubscriptionMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  toggleSubscriptionMutation.mutate({ nextSubscribed: !isSubscribed });
                }}
              >
                {toggleSubscriptionMutation.isPending
                  ? 'Updating...'
                  : isSubscribed
                    ? 'Following'
                    : 'Follow thread'}
              </Button>
              <Link
                to="/account"
                className="text-sm text-white/60 transition hover:text-cyan-200"
              >
                View all followed threads
              </Link>
            </div>
          </div>
        </section>
      ) : null}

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
            <Textarea
              className="min-h-28 resize-y"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your reply..."
              disabled={!canWrite || createPostMutation.isPending}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-white/50">{content.trim().length}/10000</p>
              <Button
                type="submit"
                disabled={!canWrite || createPostMutation.isPending}
              >
                Post reply
              </Button>
            </div>
            {formError ? <p className="mt-2 text-sm text-red-400">{formError}</p> : null}
          </form>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {data?.data.posts.map((post) => (
          <article
            key={post.id}
            id={`post-${post.id}`}
            className="scroll-mt-24 rounded-xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-cyan-200">{post.author.username}</p>
              <div className="flex items-center gap-2">
                {userId && !activeBan && post.authorId !== userId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={reportPostMutation.isPending}
                    onClick={() => {
                      setActionError(null);
                      setActionNotice(null);
                      setReportPostId(post.id);
                      setReportReason('');
                      setReportReasonError(null);
                    }}
                  >
                    Report
                  </Button>
                ) : null}

                {isAdmin && post.authorId !== userId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/moderation/users/${post.authorId}/ban`)}
                  >
                    Ban
                  </Button>
                ) : null}

                {userId && !activeBan && (isAdmin || userId === post.authorId) ? (
                  <AlertDialog
                    open={deletePostId === post.id}
                    onOpenChange={(open) => setDeletePostId(open ? post.id : null)}
                  >
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deletePostMutation.isPending}
                        onClick={() => {
                          setActionError(null);
                          setActionNotice(null);
                        }}
                      >
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                        <AlertDialogDescription>
                          The post will be soft-deleted and hidden from the regular thread view.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel asChild>
                          <Button variant="secondary">Cancel</Button>
                        </AlertDialogCancel>
                        <AlertDialogAction asChild>
                          <Button
                            variant="destructive"
                            disabled={deletePostMutation.isPending}
                            onClick={() => {
                              deletePostMutation.mutate(
                                { postId: post.id },
                                { onSuccess: () => setDeletePostId(null) },
                              );
                            }}
                          >
                            Delete post
                          </Button>
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : null}

                {userId && !activeBan && userId === post.authorId && !threadLocked ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={updatePostMutation.isPending}
                    onClick={() => {
                      setEditError(null);
                      setEditingPostId(post.id);
                      setEditContent(post.content);
                    }}
                  >
                    Edit
                  </Button>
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
                <Textarea
                  className="min-h-28 resize-y"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  disabled={updatePostMutation.isPending}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-white/50">{editContent.trim().length}/10000</p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setEditingPostId(null);
                        setEditContent('');
                        setEditError(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={updatePostMutation.isPending}
                    >
                      Save
                    </Button>
                  </div>
                </div>
                {editError ? <p className="mt-2 text-sm text-red-400">{editError}</p> : null}
              </form>
            ) : (
              <>
                <p className="mt-3 whitespace-pre-wrap text-white/85">{post.content}</p>
                <PostReactions
                  post={post}
                  currentUserId={userId}
                  isBanned={Boolean(activeBan)}
                  isPending={toggleReactionMutation.isPending}
                  onToggle={(nextReaction) => {
                    setActionError(null);
                    setActionNotice(null);
                    toggleReactionMutation.mutate({ postId: post.id, nextReaction });
                  }}
                />
              </>
            )}
          </article>
        ))}
      </div>

      <Dialog
        open={Boolean(reportPostId)}
        onOpenChange={(open) => {
          if (!open) {
            setReportPostId(null);
            setReportReason('');
            setReportReasonError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report post</DialogTitle>
            <DialogDescription>
              Leave enough detail for moderators to understand why this post should be reviewed.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            className="mt-4 min-h-28 resize-y"
            value={reportReason}
            onChange={(event) => {
              setReportReason(event.target.value);
              if (reportReasonError) {
                setReportReasonError(null);
              }
            }}
            placeholder="Explain what is wrong with this post"
          />
          <p className="mt-2 text-xs text-white/45">{reportReason.trim().length}/1000</p>
          {reportReasonError ? <p className="mt-2 text-sm text-red-400">{reportReasonError}</p> : null}

          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setReportPostId(null);
                setReportReason('');
                setReportReasonError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={reportPostMutation.isPending}
              onClick={() => {
                const trimmed = reportReason.trim();
                if (trimmed.length < 10) {
                  setReportReasonError('Please provide at least 10 characters.');
                  return;
                }
                if (!reportPostId) return;

                reportPostMutation.mutate(
                  { postId: reportPostId, reason: trimmed },
                  {
                    onSuccess: () => {
                      setReportPostId(null);
                      setReportReason('');
                      setReportReasonError(null);
                    },
                  },
                );
              }}
            >
              Send report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
