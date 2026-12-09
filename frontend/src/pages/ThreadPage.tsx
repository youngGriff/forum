import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
import type { PostItem } from '../api/types';
import { Button } from '../components/ui/button';
import { PaginationControls } from '../components/ui/pagination-controls';
import { ReplyComposer } from '../components/thread/ReplyComposer';
import { ReportPostDialog } from '../components/thread/ReportPostDialog';
import { ThreadFollowCard } from '../components/thread/ThreadFollowCard';
import { ThreadHeader } from '../components/thread/ThreadHeader';
import { ThreadPostCard } from '../components/thread/ThreadPostCard';
import { useLocalStorageDraft } from '../hooks/useLocalStorageDraft';
import { usePostReaction } from '../hooks/usePostReaction';
import { useThreadSubscription } from '../hooks/useThreadSubscription';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { authStore } from '../store/authStore';
import { useCanModerateCategory } from '../store/useCanModerateCategory';
import { wsStore } from '../store/wsStore';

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
  const activeBan = authStore((s) => s.activeBan);
  const isAdmin = authStore((s) => s.permissions.isAdmin);
  const joinThread = wsStore((s) => s.joinThread);
  const leaveThread = wsStore((s) => s.leaveThread);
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

  const thread = data?.data.thread;
  const category = data?.data.category;
  const posts = data?.data.posts ?? [];
  const threadLocked = Boolean(thread?.isLocked);
  const threadPinned = Boolean(thread?.isPinned);
  const isSubscribed = Boolean(thread?.isSubscribed);
  const isMuted = Boolean(thread?.isMuted);
  const editingPost = posts.find((post) => post.id === editingPostId) ?? null;
  const canWrite = Boolean(userId) && !activeBan && !threadLocked;
  const canDeleteThread =
    Boolean(userId) && !activeBan && (Boolean(isAdmin) || thread?.authorId === userId);
  const canModerateThisCategory = useCanModerateCategory(category?.id);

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

  const clearActionFeedback = () => {
    setActionError(null);
    setActionNotice(null);
  };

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
      if (category?.slug) {
        navigate(`/c/${category.slug}`, { replace: true });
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
      if (category?.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(category.slug) });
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
      if (category?.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(category.slug) });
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
      if (category?.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(category.slug) });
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
      if (category?.slug) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(category.slug) });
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
        posts.find((post) => post.id === input.postId)?.quoteIds ?? [],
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
      nextMuted ? muteThreadNotifications(id ?? '') : unmuteThreadNotifications(id ?? ''),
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

  const handleQuotePost = (post: PostItem) => {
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
      replyTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleReplySubmit = () => {
    setFormError(null);
    if (!content.trim()) {
      setFormError('Write something first.');
      return;
    }
    if (!canWrite) return;
    createPostMutation.mutate();
  };

  const handleEditSubmit = (postId: string, nextContent: string) => {
    setEditError(null);
    if (!nextContent) {
      setEditError('Write something first.');
      return;
    }
    updatePostMutation.mutate({ postId, content: nextContent });
  };

  const handleReportDialogOpenChange = (open: boolean) => {
    if (!open) {
      setReportPostId(null);
      setReportReason('');
      setReportReasonError(null);
    }
  };

  useEffect(() => {
    if (previousPageRef.current !== page) {
      headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      previousPageRef.current = page;
    }
  }, [page]);

  return (
    <div>
      <ThreadHeader
        headerRef={headerRef}
        threadId={id}
        title={thread?.title ?? `Thread: ${id}`}
        categoryName={category?.name}
        viewCount={thread?.viewCount}
        isPinned={threadPinned}
        isLocked={threadLocked}
        canModerate={canModerateThisCategory}
        canDeleteThread={canDeleteThread}
        deleteThreadOpen={deleteThreadOpen}
        isPinPending={pinMutation.isPending || unpinMutation.isPending}
        isLockPending={lockMutation.isPending || unlockMutation.isPending}
        isDeletePending={deleteThreadMutation.isPending}
        onDeleteThreadOpenChange={setDeleteThreadOpen}
        onTogglePin={() => {
          if (threadPinned) unpinMutation.mutate();
          else pinMutation.mutate();
        }}
        onToggleLock={() => {
          if (threadLocked) unlockMutation.mutate();
          else lockMutation.mutate();
        }}
        onDeleteThread={() => {
          deleteThreadMutation.mutate(undefined, {
            onSuccess: () => setDeleteThreadOpen(false),
          });
        }}
        onActionStart={clearActionFeedback}
      />
      {actionError ? <p className="mt-3 text-sm text-red-400">{actionError}</p> : null}
      {actionNotice ? <p className="mt-3 text-sm text-emerald-200/90">{actionNotice}</p> : null}

      {user ? (
        <ThreadFollowCard
          isSubscribed={isSubscribed}
          isMuted={isMuted}
          isSubscriptionPending={toggleSubscriptionMutation.isPending}
          isMutePending={toggleThreadMuteMutation.isPending}
          onToggleSubscription={() => {
            clearActionFeedback();
            toggleSubscriptionMutation.mutate({ nextSubscribed: !isSubscribed });
          }}
          onToggleMute={() => {
            clearActionFeedback();
            toggleThreadMuteMutation.mutate(!isMuted);
          }}
        />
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

      {!isLoading && !threadErrorMessage && posts.length === 0 ? (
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
        {posts.map((post) => (
          <ThreadPostCard
            key={post.id}
            post={post}
            currentUserId={userId}
            isAdmin={Boolean(isAdmin)}
            isBanned={Boolean(activeBan)}
            canWrite={canWrite}
            threadLocked={threadLocked}
            isEditing={editingPostId === post.id}
            editContent={editContent}
            editError={editError}
            editDraftMessage={editDraftMessage}
            deleteDialogOpen={deletePostId === post.id}
            isSavePending={toggleSavedPostMutation.isPending}
            isReportPending={reportPostMutation.isPending}
            isDeletePending={deletePostMutation.isPending}
            isUpdatePending={updatePostMutation.isPending}
            isReactionPending={toggleReactionMutation.isPending}
            editTextareaRef={editTextareaRef}
            onActionStart={clearActionFeedback}
            onSaveToggle={(targetPost) => {
              toggleSavedPostMutation.mutate({
                postId: targetPost.id,
                nextSaved: !targetPost.isSaved,
              });
            }}
            onQuote={handleQuotePost}
            onReport={(postId) => {
              setReportPostId(postId);
              setReportReason('');
              setReportReasonError(null);
            }}
            onBanAuthor={(authorId) => navigate(`/moderation/users/${authorId}/ban`)}
            onDeleteOpenChange={(open) => setDeletePostId(open ? post.id : null)}
            onConfirmDelete={() => {
              deletePostMutation.mutate(
                { postId: post.id },
                { onSuccess: () => setDeletePostId(null) },
              );
            }}
            onEditStart={() => {
              setEditError(null);
              setEditingPostId(post.id);
              requestAnimationFrame(() => {
                editTextareaRef.current?.focus();
              });
            }}
            onEditCancel={() => {
              setEditingPostId(null);
              setEditError(null);
            }}
            onEditContentChange={setEditContent}
            onEditSubmit={(nextContent) => handleEditSubmit(post.id, nextContent)}
            onToggleReaction={(nextReaction) => {
              clearActionFeedback();
              toggleReactionMutation.mutate({ postId: post.id, nextReaction });
            }}
            onUploadImage={handleComposerImageUpload}
          />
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

      <ReplyComposer
        isAuthenticated={Boolean(user)}
        isBanned={Boolean(activeBan)}
        banMessage={banMessage}
        isThreadLocked={threadLocked}
        canWrite={canWrite}
        content={content}
        draftMessage={replyDraftMessage}
        formError={formError}
        isPending={createPostMutation.isPending}
        textareaRef={replyTextareaRef}
        onContentChange={setContent}
        onSubmit={handleReplySubmit}
        onUploadImage={handleComposerImageUpload}
      />

      <ReportPostDialog
        open={Boolean(reportPostId)}
        reason={reportReason}
        reasonError={reportReasonError}
        isPending={reportPostMutation.isPending}
        onOpenChange={handleReportDialogOpenChange}
        onReasonChange={setReportReason}
        onReasonErrorChange={setReportReasonError}
        onSubmit={(reason) => {
          if (!reportPostId) return;

          reportPostMutation.mutate(
            { postId: reportPostId, reason },
            {
              onSuccess: () => {
                setReportPostId(null);
                setReportReason('');
                setReportReasonError(null);
              },
            },
          );
        }}
      />
    </div>
  );
};
