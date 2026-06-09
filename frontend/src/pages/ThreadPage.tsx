import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, Quote } from 'lucide-react';
import {
  createPost,
  deletePost,
  getThread,
  reportPost,
  savePost,
  unsavePost,
  uploadComposerImage,
  updatePost,
} from '../api/posts.api';
import { deleteThread } from '../api/threads.api';
import { lockThread, pinThread, unlockThread, unpinThread } from '../api/moderation.api';
import { muteThreadNotifications, unmuteThreadNotifications } from '../api/notifications.api';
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
import { wsStore } from '../store/wsStore';
import { useCanModerateCategory } from '../store/useCanModerateCategory';
import { normalizeApiError } from '../lib/apiErrors';
import { useLocalStorageDraft } from '../hooks/useLocalStorageDraft';
import { usePostReaction } from '../hooks/usePostReaction';
import { useThreadSubscription } from '../hooks/useThreadSubscription';
import { PostReactions } from '../components/post/PostReactions';
import { MarkdownEditor } from '../components/post/MarkdownEditor';
import { MarkdownContent } from '../components/post/MarkdownContent';
import { PaginationControls } from '../components/ui/pagination-controls';
import { getAvatarVariantUrl } from '../lib/avatar';

const quotePostIntoMarkdown = (input: { authorUsername: string; content: string }) => {
  const normalizedLines = input.content
    .trim()
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line, index, lines) => !(line === '' && lines[index - 1] === ''))
    .slice(0, 8);

  const clippedLines = normalizedLines.join('\n');
  const clippedContent =
    clippedLines.length > 360 ? `${clippedLines.slice(0, 357)}...` : clippedLines;
  const safeContent = clippedContent || '[quoted post]';
  const quotedBody = safeContent
    .split('\n')
    .map((line) => `> ${line || '>'}`)
    .join('\n');

  return `> @${input.authorUsername} wrote:\n${quotedBody}\n\n`;
};

export const ThreadPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const user = authStore((s) => s.user);
  const userId = user?.id ?? null;
  const joinThread = wsStore((s) => s.joinThread);
  const leaveThread = wsStore((s) => s.leaveThread);
  const activeBan = authStore((s) => s.activeBan);
  const isAdmin = authStore((s) => s.permissions.isAdmin);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [replyQuoteIds, setReplyQuoteIds] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteThreadOpen, setDeleteThreadOpen] = useState(false);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportReasonError, setReportReasonError] = useState<string | null>(null);
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const headerRef = useRef<HTMLDivElement | null>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previousPageRef = useRef(page);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.posts.byThread(id ?? '', page),
    queryFn: () => getThread(id ?? '', page),
    enabled: Boolean(id),
  });

  const threadLocked = Boolean(data?.data.thread.isLocked);
  const threadPinned = Boolean(data?.data.thread.isPinned);
  const isSubscribed = Boolean(data?.data.thread.isSubscribed);
  const isMuted = Boolean(data?.data.thread.isMuted);
  const editingPost = data?.data.posts.find((post) => post.id === editingPostId) ?? null;
  const {
    value: content,
    setValue: setContent,
    clearDraft: clearReplyDraft,
    lastSavedAt: replyDraftSavedAt,
    restoredFromDraft: replyDraftRestored,
  } = useLocalStorageDraft({
    storageKey: id ? `thread:${id}:reply-draft` : null,
    initialValue: '',
  });
  const {
    value: editContent,
    setValue: setEditContent,
    clearDraft: clearEditDraft,
    lastSavedAt: editDraftSavedAt,
    restoredFromDraft: editDraftRestored,
  } = useLocalStorageDraft({
    storageKey: editingPostId && id ? `thread:${id}:edit-draft:${editingPostId}` : null,
    initialValue: editingPost?.content ?? '',
  });
  const canWrite = Boolean(userId) && !activeBan && !threadLocked;
  const canDeleteThread =
    Boolean(userId) && !activeBan && (Boolean(isAdmin) || data?.data.thread.authorId === userId);
  const canModerateThisCategory = useCanModerateCategory(data?.data.category.id);

  const banMessage = useMemo(() => {
    if (!activeBan) return null;
    const until = activeBan.expiresAt
      ? ` until ${new Date(activeBan.expiresAt).toLocaleString()}`
      : '';
    return `You are banned${until}. Reason: ${activeBan.reason}`;
  }, [activeBan]);

  const handleComposerImageUpload = async (file: File) => {
    const result = await uploadComposerImage(file);
    return result.data;
  };

  const replyDraftMessage = useMemo(() => {
    if (replyDraftRestored && content.trim()) {
      return 'Recovered your local draft.';
    }
    if (replyDraftSavedAt && content.trim()) {
      return `Draft saved locally at ${new Date(replyDraftSavedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}.`;
    }
    return 'Draft autosaves locally in this browser.';
  }, [content, replyDraftRestored, replyDraftSavedAt]);

  const editDraftMessage = useMemo(() => {
    if (!editingPostId) {
      return null;
    }
    if (editDraftRestored && editContent.trim()) {
      return 'Recovered your local edit draft.';
    }
    if (editDraftSavedAt && editContent.trim()) {
      return `Draft saved locally at ${new Date(editDraftSavedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}.`;
    }
    return 'Draft autosaves locally in this browser.';
  }, [editContent, editDraftRestored, editDraftSavedAt, editingPostId]);

  useEffect(() => {
    if (!id) {
      return undefined;
    }

    joinThread(id);
    return () => leaveThread(id);
  }, [id, joinThread, leaveThread]);

  const createPostMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing thread id');
      return createPost(id, content.trim(), replyQuoteIds);
    },
    onSuccess: async () => {
      setContent('');
      setReplyQuoteIds([]);
      clearReplyDraft();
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads.all(data.data.category.slug),
        });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads.all(data.data.category.slug),
        });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads.all(data.data.category.slug),
        });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      if (data?.data.category.slug) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads.all(data.data.category.slug),
        });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setActionError(parsed.message);
    },
  });

  const reportPostMutation = useMutation({
    mutationFn: async (input: { postId: string; reason: string }) =>
      reportPost(input.postId, input.reason),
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
    mutationFn: async (input: { postId: string; content: string }) =>
      updatePost(
        input.postId,
        input.content,
        data?.data.posts.find((post) => post.id === input.postId)?.quoteIds ?? [],
      ),
    onSuccess: async () => {
      setEditError(null);
      clearEditDraft();
      setEditingPostId(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setEditError(parsed.message);
    },
  });

  const toggleSavedPostMutation = useMutation({
    mutationFn: async (input: { postId: string; nextSaved: boolean }) => {
      if (input.nextSaved) {
        return savePost(input.postId);
      }

      return unsavePost(input.postId);
    },
    onSuccess: async (_result, variables) => {
      setActionError(null);
      setActionNotice(variables.nextSaved ? 'Post saved.' : 'Post removed from saved posts.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.savedPostsAll() });
    },
    onError: (err) => {
      setActionNotice(null);
      setActionError(normalizeApiError(err).message);
    },
  });

  const toggleThreadMuteMutation = useMutation({
    mutationFn: async (nextMuted: boolean) =>
      nextMuted
        ? muteThreadNotifications(id ?? '')
        : unmuteThreadNotifications(id ?? ''),
    onSuccess: async (_data, nextMuted) => {
      setActionError(null);
      setActionNotice(nextMuted ? 'Thread notifications muted.' : 'Thread notifications restored.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(id ?? '') });
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications.preferences() });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      setActionError(normalizeApiError(err).message);
    },
  });

  const toggleReactionMutation = usePostReaction(id, (message) => setActionError(message));
  const toggleSubscriptionMutation = useThreadSubscription(id, (message) =>
    setActionError(message),
  );
  const threadErrorMessage = isError ? normalizeApiError(error).message : null;
  const totalPosts = data?.data.pagination.total ?? 0;
  const pageSize = data?.data.pagination.limit ?? 20;
  const totalPages = Math.max(1, Math.ceil(totalPosts / pageSize));

  const setPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) {
      next.set('page', String(nextPage));
    } else {
      next.delete('page');
    }
    setSearchParams(next);
  };

  useEffect(() => {
    if (previousPageRef.current !== page) {
      headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      previousPageRef.current = page;
    }
  }, [page]);

  return (
    <div>
      <div
        ref={headerRef}
        className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
      >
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
            <span className="rounded-full bg-cyan-400/15 px-2 py-1 text-xs text-cyan-200">
              Pinned
            </span>
          ) : null}
          {threadLocked ? (
            <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-200">
              Locked
            </span>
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
              {id ? (
                <Link
                  className="text-sm text-white/60 hover:text-cyan-200"
                  to={`/moderation/audit?threadId=${id}`}
                >
                  History
                </Link>
              ) : null}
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
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Thread follow</p>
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
              <Button
                type="button"
                variant={isMuted ? 'default' : 'secondary'}
                disabled={toggleThreadMuteMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionNotice(null);
                  toggleThreadMuteMutation.mutate(!isMuted);
                }}
              >
                {toggleThreadMuteMutation.isPending
                  ? 'Updating...'
                  : isMuted
                    ? 'Muted'
                    : 'Mute thread'}
              </Button>
              <Link to="/account" className="text-sm text-white/60 transition hover:text-cyan-200">
                View all followed threads
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {isLoading ? <p className="mt-6 text-white/50">Loading thread...</p> : null}
      {threadErrorMessage ? (
        <div className="mt-6 rounded-2xl border border-rose-300/20 bg-rose-500/10 p-5">
          <p className="text-lg font-medium text-rose-100">Could not load this thread</p>
          <p className="mt-2 text-sm text-rose-100/80">{threadErrorMessage}</p>
          <div className="mt-4">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Go back
            </Button>
          </div>
        </div>
      ) : null}

      {!isLoading && !threadErrorMessage && data?.data.posts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
          <p className="text-lg text-white">No replies yet</p>
          <p className="mt-2 text-sm text-white/55">
            {canWrite
              ? 'Be the first one to set the tone for this discussion.'
              : 'This thread is quiet for now.'}
          </p>
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {data?.data.posts.map((post) => (
          <article
            key={post.id}
            id={`post-${post.id}`}
            className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 text-xs font-semibold text-cyan-200">
                  {post.author.avatar ? (
                    <img
                      src={
                        getAvatarVariantUrl(post.author.avatar, 'preview') ??
                        getAvatarVariantUrl(post.author.avatar, 'original') ??
                        undefined
                      }
                      alt={post.author.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    post.author.username[0]?.toUpperCase() ?? '?'
                  )}
                </div>
                <div>
                  <Link
                    className="text-sm text-cyan-200 transition hover:text-cyan-100"
                    to={`/u/${post.author.username}`}
                  >
                    {post.author.username}
                  </Link>
                  {post.updatedAt !== post.createdAt ? (
                    <p className="mt-1 text-xs text-white/35">
                      edited {new Date(post.updatedAt).toLocaleString()}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {userId ? (
                  <>
                    <Button
                      type="button"
                      variant={post.isSaved ? 'success' : 'ghost'}
                      size="sm"
                      disabled={toggleSavedPostMutation.isPending}
                      title={post.isSaved ? 'Remove from saved posts' : 'Save this post'}
                      onClick={() => {
                        setActionError(null);
                        setActionNotice(null);
                        toggleSavedPostMutation.mutate({
                          postId: post.id,
                          nextSaved: !post.isSaved,
                        });
                      }}
                    >
                      <Bookmark className="h-4 w-4" />
                      {post.isSaved ? 'Saved' : 'Save'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!canWrite}
                      title={canWrite ? 'Insert quote into reply' : 'You cannot reply right now'}
                      onClick={() => {
                        const quoteBlock = quotePostIntoMarkdown({
                          authorUsername: post.author.username,
                          content: post.content,
                        });

                        setFormError(null);
                        setReplyQuoteIds((current) => {
                          if (current.includes(post.id) || current.length >= 5) {
                            return current;
                          }

                          return [...current, post.id];
                        });
                        setContent((current) => {
                          const prefix = current.trim().length > 0 ? `${current.trimEnd()}\n\n` : '';
                          return `${prefix}${quoteBlock}`;
                        });

                        requestAnimationFrame(() => {
                          replyTextareaRef.current?.focus();
                          replyTextareaRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          });
                        });
                      }}
                    >
                      <Quote className="h-4 w-4" />
                      Quote
                    </Button>
                  </>
                ) : null}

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
                      requestAnimationFrame(() => {
                        editTextareaRef.current?.focus();
                      });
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
                <MarkdownEditor
                  value={editContent}
                  onChange={setEditContent}
                  disabled={updatePostMutation.isPending}
                  textareaRef={editTextareaRef}
                  minHeightClassName="min-h-28"
                  onUploadImage={handleComposerImageUpload}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/50">{editContent.trim().length}/10000</p>
                    {editDraftMessage ? (
                      <p className="mt-1 text-xs text-white/45">{editDraftMessage}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setEditingPostId(null);
                        setEditError(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updatePostMutation.isPending}>
                      Save
                    </Button>
                  </div>
                </div>
                {editError ? <p className="mt-2 text-sm text-red-400">{editError}</p> : null}
              </form>
            ) : (
              <>
                <div className="mt-3">
                  <MarkdownContent content={post.content} quotes={post.quotes} />
                </div>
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

      {data && totalPages > 1 ? (
        <PaginationControls
          className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          page={page}
          totalPages={totalPages}
          totalItems={totalPosts}
          onPageChange={setPage}
        />
      ) : null}

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-white/70">Reply</p>
            <p className="mt-1 text-xs text-white/45">
              Markdown supported. Use quotes, emphasis, links, and code blocks.
            </p>
          </div>
          {threadLocked ? (
            <span className="text-xs text-amber-200/90">Thread is locked</span>
          ) : null}
        </div>

        {!user ? (
          <p className="mt-3 text-sm text-white/60">
            <Link className="transition text-cyan-200 hover:text-cyan-100" to="/login">Sign in to reply.</Link>
          </p>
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
            <MarkdownEditor
              value={content}
              onChange={setContent}
              placeholder="Write your reply..."
              disabled={!canWrite || createPostMutation.isPending}
              textareaRef={replyTextareaRef}
              previewEmptyMessage="Nothing to preview yet. Start writing and your markdown will render here."
              onUploadImage={handleComposerImageUpload}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-white/50">{content.trim().length}/10000</p>
                <p className="mt-1 text-xs text-white/45">{replyDraftMessage}</p>
              </div>
              <Button type="submit" disabled={!canWrite || createPostMutation.isPending}>
                Post reply
              </Button>
            </div>
            {formError ? <p className="mt-2 text-sm text-red-400">{formError}</p> : null}
          </form>
        )}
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
          {reportReasonError ? (
            <p className="mt-2 text-sm text-red-400">{reportReasonError}</p>
          ) : null}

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
