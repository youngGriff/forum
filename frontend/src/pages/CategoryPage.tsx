import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createThread, getThreadsByCategory } from '../api/threads.api';
import { muteCategoryNotifications, unmuteCategoryNotifications } from '../api/notifications.api';
import { uploadComposerImage } from '../api/posts.api';
import { authStore } from '../store/authStore';
import { queryKeys } from '../lib/queryKeys';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { MarkdownEditor } from '../components/post/MarkdownEditor';
import { normalizeApiError } from '../lib/apiErrors';

export const CategoryPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const user = authStore((state) => state.user);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.threads.byCategory(slug ?? '', 1),
    queryFn: () => getThreadsByCategory(slug ?? '', 1),
    enabled: Boolean(slug),
  });
  const createThreadMutation = useMutation({
    mutationFn: createThread,
    onSuccess: async (createdThread) => {
      setTitle('');
      setContent('');
      setFormError(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.threads.byCategory(slug ?? '', 1),
      });
      navigate(`/t/${createdThread.data.id}`);
    },
    onError: (err) => {
      setFormError(normalizeApiError(err).message);
    },
  });
  const toggleCategoryMuteMutation = useMutation({
    mutationFn: async (nextMuted: boolean) => {
      const categoryId = data?.data.category.id;
      if (!categoryId) {
        throw new Error('Category not loaded');
      }

      return nextMuted
        ? muteCategoryNotifications(categoryId)
        : unmuteCategoryNotifications(categoryId);
    },
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.threads.byCategory(slug ?? '', 1),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications.preferences() });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      setActionError(normalizeApiError(err).message);
    },
  });
  const categoryErrorMessage = isError ? normalizeApiError(error).message : null;
  const isMuted = Boolean(data?.data.category.isMuted);
  const handleComposerImageUpload = async (file: File) => {
    const result = await uploadComposerImage(file);
    return result.data;
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">
        {data?.data.category.name ?? `Category: ${slug}`}
      </h1>
      <p className="mt-2 text-white/70">
        {data?.data.category.description ?? 'Threads will appear here.'}
      </p>
      {user && data?.data.category ? (
        <div className="mt-4 flex items-center gap-3">
          <Button
            type="button"
            variant={isMuted ? 'default' : 'secondary'}
            disabled={toggleCategoryMuteMutation.isPending}
            onClick={() => {
              setActionError(null);
              toggleCategoryMuteMutation.mutate(!isMuted);
            }}
          >
            {toggleCategoryMuteMutation.isPending
              ? 'Updating...'
              : isMuted
                ? 'Muted category'
                : 'Mute category'}
          </Button>
          <p className="text-sm text-white/55">
            {isMuted
              ? 'Thread-linked notifications from this category are muted.'
              : 'Mute notifications tied to threads in this category.'}
          </p>
        </div>
      ) : null}
      {actionError ? <p className="mt-3 text-sm text-red-400">{actionError}</p> : null}

      {user && data?.data.category ? (
        <form
          className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setFormError(null);
            if (!title.trim()) {
              setFormError('Thread title cannot be empty.');
              return;
            }
            if (!content.trim()) {
              setFormError('First post cannot be empty.');
              return;
            }
            createThreadMutation.mutate({
              title: title.trim(),
              content: content.trim(),
              categoryId: data.data.category.id,
            });
          }}
        >
          <label className="text-sm text-white/75" htmlFor="thread-title">
            New thread
          </label>
          <div className="mt-2 flex gap-2">
            <Input
              id="thread-title"
              className="flex-1"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Thread title"
            />
            <Button type="submit" disabled={createThreadMutation.isPending}>
              Create
            </Button>
          </div>
          <div className="mt-3">
            <MarkdownEditor
              value={content}
              onChange={setContent}
              placeholder="Write the first post for this thread..."
              disabled={createThreadMutation.isPending}
              minHeightClassName="min-h-40"
              previewEmptyMessage="Your opening post preview will appear here."
              onUploadImage={handleComposerImageUpload}
              uploadButtonLabel="Add image"
            />
          </div>
          <p className="mt-3 text-xs text-white/50">
            New threads now publish with their opening post, so members land in a complete discussion.
          </p>
          {formError ? <p className="mt-2 text-sm text-red-400">{formError}</p> : null}
        </form>
      ) : null}

      {isLoading ? <p className="mt-6 text-white/50">Loading threads...</p> : null}
      {categoryErrorMessage ? (
        <div className="mt-6 rounded-2xl border border-rose-300/20 bg-rose-500/10 p-5">
          <p className="text-lg font-medium text-rose-100">Could not load this category</p>
          <p className="mt-2 text-sm text-rose-100/80">{categoryErrorMessage}</p>
        </div>
      ) : null}

      <div className="mt-6 space-y-3">
        {!isLoading && !categoryErrorMessage && data?.data.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
            <p className="text-lg text-white">No threads yet</p>
            <p className="mt-2 text-sm text-white/55">
              {user ? 'Start the first discussion in this category.' : 'This category is waiting for its first thread.'}
            </p>
          </div>
        ) : null}
        {data?.data.items.map((thread) => (
          <div
            key={thread.id}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/40 hover:bg-white/[0.05]"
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
            <Link to={`/t/${thread.id}`}>
              <h2 className="mt-3 text-lg font-medium text-white">{thread.title}</h2>
            </Link>
            <p className="mt-2 text-sm text-white/60">
              By{' '}
              <Link className="text-cyan-200 hover:text-cyan-100" to={`/u/${thread.author.username}`}>
                {thread.author.username}
              </Link>{' '}
              · {thread.viewCount} views
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
