import { useMemo, useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAccountSavedPosts } from '../api/auth.api';
import { unsavePost } from '../api/posts.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const SAVED_POSTS_FETCH_LIMIT = 100;
const ALL_SAVED_CATEGORIES = '__all_categories__';
const ALL_SAVED_THREADS = '__all_threads__';

const formatDate = (value: string | null) => {
  if (!value) {
    return 'Not set';
  }
  return new Date(value).toLocaleString();
};

export const SavedPostsPage = () => {
  const queryClient = useQueryClient();
  const [savedPostsNotice, setSavedPostsNotice] = useState<string | null>(null);
  const [savedPostsSearch, setSavedPostsSearch] = useState('');
  const [selectedSavedCategoryId, setSelectedSavedCategoryId] = useState(ALL_SAVED_CATEGORIES);
  const [selectedSavedThreadId, setSelectedSavedThreadId] = useState(ALL_SAVED_THREADS);

  const {
    data: savedPostsData,
    isLoading: isLoadingSavedPosts,
    error: savedPostsError,
  } = useQuery({
    queryKey: queryKeys.account.savedPosts(SAVED_POSTS_FETCH_LIMIT),
    queryFn: () => getAccountSavedPosts(SAVED_POSTS_FETCH_LIMIT),
  });

  const savedPosts = savedPostsData?.data ?? [];

  const savedPostCategoryOptions = useMemo(() => {
    return Array.from(
      new Map(savedPosts.map((post) => [post.category.id, post.category])).values(),
    ).sort((left, right) => left.name.localeCompare(right.name));
  }, [savedPosts]);

  const savedPostThreadOptions = useMemo(() => {
    const scopedPosts =
      selectedSavedCategoryId === ALL_SAVED_CATEGORIES
        ? savedPosts
        : savedPosts.filter((post) => post.category.id === selectedSavedCategoryId);

    return Array.from(
      new Map(scopedPosts.map((post) => [post.thread.id, post.thread])).values(),
    ).sort((left, right) => left.title.localeCompare(right.title));
  }, [savedPosts, selectedSavedCategoryId]);

  const normalizedSavedPostsSearch = savedPostsSearch.trim().toLowerCase();

  const filteredSavedPosts = useMemo(() => {
    return savedPosts.filter((post) => {
      if (
        selectedSavedCategoryId !== ALL_SAVED_CATEGORIES &&
        post.category.id !== selectedSavedCategoryId
      ) {
        return false;
      }

      if (selectedSavedThreadId !== ALL_SAVED_THREADS && post.thread.id !== selectedSavedThreadId) {
        return false;
      }

      if (!normalizedSavedPostsSearch) {
        return true;
      }

      const haystack = [
        post.thread.title,
        post.category.name,
        post.author.username,
        post.excerpt,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedSavedPostsSearch);
    });
  }, [normalizedSavedPostsSearch, savedPosts, selectedSavedCategoryId, selectedSavedThreadId]);

  useEffect(() => {
    if (
      selectedSavedThreadId !== ALL_SAVED_THREADS &&
      !savedPostThreadOptions.some((thread) => thread.id === selectedSavedThreadId)
    ) {
      setSelectedSavedThreadId(ALL_SAVED_THREADS);
    }
  }, [savedPostThreadOptions, selectedSavedThreadId]);

  const unsavePostMutation = useMutation({
    mutationFn: (postId: string) => unsavePost(postId),
    onMutate: async (postId) => {
      setSavedPostsNotice(null);
      await queryClient.cancelQueries({ queryKey: queryKeys.account.savedPostsAll() });

      const previousEntries = queryClient.getQueriesData({
        queryKey: queryKeys.account.savedPostsAll(),
      });

      queryClient.setQueriesData({ queryKey: queryKeys.account.savedPostsAll() }, (current) => {
        if (
          !current ||
          typeof current !== 'object' ||
          !('data' in current) ||
          !Array.isArray((current as { data?: unknown }).data)
        ) {
          return current;
        }

        return {
          ...(current as { data: typeof savedPosts }),
          data: (current as { data: typeof savedPosts }).data.filter((post) => post.id !== postId),
        };
      });

      return { previousEntries };
    },
    onSuccess: () => {
      setSavedPostsNotice('Post removed from your saved shelf.');
    },
    onError: (err, _postId, context) => {
      setSavedPostsNotice(normalizeApiError(err).message);
      context?.previousEntries.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.savedPostsAll() });
      await queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const savedPostsErrorMessage = savedPostsError ? normalizeApiError(savedPostsError).message : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.15),_transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_90px_-45px_rgba(34,211,238,0.35)]">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">Saved posts</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Your reading shelf</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
          Keep the most useful replies close and jump back to them when you need context fast.
        </p>
      </div>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-white">Saved Posts</h2>
          {savedPosts.length > 0 ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
              {filteredSavedPosts.length}/{savedPosts.length} shown
            </span>
          ) : null}
        </div>

        {savedPosts.length > 0 ? (
          <div className="mt-6 grid gap-3 lg:grid-cols-[1.3fr_0.85fr_1fr_auto]">
            <Input
              value={savedPostsSearch}
              onChange={(event) => setSavedPostsSearch(event.target.value)}
              placeholder="Search by thread, category, author, or excerpt"
            />
            <Select
              value={selectedSavedCategoryId}
              onValueChange={(value) => {
                setSelectedSavedCategoryId(value);
                setSelectedSavedThreadId(ALL_SAVED_THREADS);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SAVED_CATEGORIES}>All categories</SelectItem>
                {savedPostCategoryOptions.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedSavedThreadId}
              onValueChange={setSelectedSavedThreadId}
              disabled={savedPostThreadOptions.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    selectedSavedCategoryId === ALL_SAVED_CATEGORIES
                      ? 'All threads'
                      : 'Threads in category'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SAVED_THREADS}>All threads</SelectItem>
                {savedPostThreadOptions.map((thread) => (
                  <SelectItem key={thread.id} value={thread.id}>
                    {thread.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSavedPostsSearch('');
                setSelectedSavedCategoryId(ALL_SAVED_CATEGORIES);
                setSelectedSavedThreadId(ALL_SAVED_THREADS);
              }}
              disabled={
                !savedPostsSearch &&
                selectedSavedCategoryId === ALL_SAVED_CATEGORIES &&
                selectedSavedThreadId === ALL_SAVED_THREADS
              }
            >
              Clear
            </Button>
          </div>
        ) : null}

        {isLoadingSavedPosts ? <p className="mt-6 text-white/55">Loading saved posts...</p> : null}
        {savedPostsErrorMessage ? (
          <p className="mt-6 text-sm text-red-400">{savedPostsErrorMessage}</p>
        ) : null}
        {savedPostsNotice ? (
          <p
            className={`mt-4 text-sm ${
              savedPostsNotice.includes('removed') ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {savedPostsNotice}
          </p>
        ) : null}

        {filteredSavedPosts.length > 0 ? (
          <div className="mt-6 grid gap-3">
            {filteredSavedPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/20 hover:bg-black/20"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                        {post.category.name}
                      </span>
                      <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-[11px] text-cyan-200">
                        Saved {formatDate(post.savedAt)}
                      </span>
                    </div>
                    <Link
                      to={`/t/${post.thread.id}#post-${post.id}`}
                      className="mt-3 block text-lg font-medium text-white transition hover:text-cyan-200"
                    >
                      {post.thread.title}
                    </Link>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => unsavePostMutation.mutate(post.id)}
                    disabled={unsavePostMutation.isPending}
                    title="Remove from saved posts"
                  >
                    Remove
                  </Button>
                </div>

                <Link to={`/t/${post.thread.id}#post-${post.id}`} className="block">
                  <p className="mt-3 text-sm leading-6 text-white/70">{post.excerpt}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                    <span>Author: @{post.author.username}</span>
                    <span>Posted: {formatDate(post.createdAt)}</span>
                    <span>Open saved reply</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : savedPosts.length > 0 && !isLoadingSavedPosts ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
            <p className="text-sm text-white/70">No saved replies match the current filters.</p>
            <p className="mt-2 text-sm text-white/50">
              Try another search term, or clear the category and thread filters.
            </p>
          </div>
        ) : !isLoadingSavedPosts ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
            <p className="text-sm text-white/70">You have not saved any posts yet.</p>
            <p className="mt-2 text-sm text-white/50">
              Use the save button on any reply to keep it here for later.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
};
