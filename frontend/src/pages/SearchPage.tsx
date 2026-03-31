import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { FileSearch, Search, Sparkles } from 'lucide-react';
import { getCategories, searchPosts, searchThreads } from '../api/threads.api';
import { PostSearchResult } from '../api/types';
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

const ALL_CATEGORIES = '__all__';
const THREADS_TAB = 'threads';
const POSTS_TAB = 'posts';

const renderHighlightedExcerpt = (excerpt: string) => {
  const parts = excerpt.split(/(<<.*?>>)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith('<<') && part.endsWith('>>')) {
      return (
        <mark
          key={`${part}-${index}`}
          className="rounded bg-cyan-300/20 px-1 text-cyan-100"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }

    return <span key={`${part}-${index}`}>{part}</span>;
  });
};

type SearchTab = typeof THREADS_TAB | typeof POSTS_TAB;

const SearchTabButton = ({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant={active ? 'default' : 'secondary'}
    className="min-w-28"
    onClick={onClick}
  >
    {children}
  </Button>
);

export const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q')?.trim() ?? '';
  const categoryId = searchParams.get('categoryId')?.trim() ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const type = searchParams.get('type') === POSTS_TAB ? POSTS_TAB : THREADS_TAB;

  const [draftQuery, setDraftQuery] = useState(q);
  const [draftCategoryId, setDraftCategoryId] = useState(categoryId);
  const normalizedDraftQuery = draftQuery.trim();
  const isDraftQueryValid =
    normalizedDraftQuery.length === 0 ||
    (normalizedDraftQuery.length >= 3 && normalizedDraftQuery.length <= 25);

  useEffect(() => {
    setDraftQuery(q);
    setDraftCategoryId(categoryId);
  }, [q, categoryId]);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const categories = categoriesData?.data ?? [];
  const hasSearch = q.length > 0;
  const normalizedCategoryId = categoryId || '';

  const threadQuery = useQuery({
    queryKey: queryKeys.threads.search(q, normalizedCategoryId, page),
    queryFn: () =>
      searchThreads({
        query: q,
        categoryId: normalizedCategoryId || undefined,
        page,
      }),
    enabled: hasSearch && type === THREADS_TAB,
  });

  const postQuery = useQuery({
    queryKey: queryKeys.posts.search(q, normalizedCategoryId, page),
    queryFn: () =>
      searchPosts({
        query: q,
        categoryId: normalizedCategoryId || undefined,
        page,
      }),
    enabled: hasSearch && type === POSTS_TAB,
  });

  const activeData = type === THREADS_TAB ? threadQuery.data : postQuery.data;
  const isLoading = type === THREADS_TAB ? threadQuery.isLoading : postQuery.isLoading;
  const isFetching = type === THREADS_TAB ? threadQuery.isFetching : postQuery.isFetching;

  const totalPages = useMemo(() => {
    if (!activeData?.meta.total) {
      return 1;
    }

    return Math.max(1, Math.ceil(activeData.meta.total / activeData.meta.limit));
  }, [activeData]);

  const updateSearchParams = (next: {
    q: string;
    type?: SearchTab;
    categoryId?: string;
    page?: number;
  }) => {
    const params = new URLSearchParams();
    const nextType = next.type ?? type;

    if (nextType === POSTS_TAB) {
      params.set('type', POSTS_TAB);
    }

    if (next.q.trim()) {
      params.set('q', next.q.trim());
    }

    if (next.categoryId?.trim()) {
      params.set('categoryId', next.categoryId.trim());
    }

    if ((next.page ?? 1) > 1) {
      params.set('page', String(next.page));
    }

    setSearchParams(params);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_35%),linear-gradient(135deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_120px_rgba(0,0,0,0.35)]">
        <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-300/75">Search</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Find the right discussion
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
          Search thread titles when you know the topic. Switch to posts when you need the exact line someone wrote.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <SearchTabButton
            active={type === THREADS_TAB}
            onClick={() =>
              updateSearchParams({
                q: draftQuery,
                type: THREADS_TAB,
                categoryId: draftCategoryId || undefined,
                page: 1,
              })
            }
          >
            <Search className="h-4 w-4" />
            Threads
          </SearchTabButton>
          <SearchTabButton
            active={type === POSTS_TAB}
            onClick={() =>
              updateSearchParams({
                q: draftQuery,
                type: POSTS_TAB,
                categoryId: draftCategoryId || undefined,
                page: 1,
              })
            }
          >
            <FileSearch className="h-4 w-4" />
            Posts
          </SearchTabButton>
        </div>

        <form
          className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 md:grid-cols-[minmax(0,1fr)_220px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            updateSearchParams({
              q: draftQuery,
              type,
              categoryId: draftCategoryId || undefined,
              page: 1,
            });
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
            <Input
              value={draftQuery}
              onChange={(event) => setDraftQuery(event.target.value)}
              placeholder={
                type === THREADS_TAB ? 'Search threads by title' : 'Search posts by content'
              }
              className="pl-10"
              maxLength={25}
            />
          </div>

          <Select
            value={draftCategoryId || ALL_CATEGORIES}
            onValueChange={(value) => setDraftCategoryId(value === ALL_CATEGORIES ? '' : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button type="submit" disabled={!normalizedDraftQuery || !isDraftQueryValid}>
            Search
          </Button>
        </form>

        {!isDraftQueryValid ? (
          <p className="mt-3 text-sm text-amber-200/85">
            Search query must be between 3 and 25 characters.
          </p>
        ) : null}
      </div>

      {!hasSearch ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-white/55">
          {type === THREADS_TAB
            ? 'Start with a thread title. We will show the best matching discussions here.'
            : 'Drop in a phrase or concept. Full-text search will bring back matching posts with context.'}
        </div>
      ) : null}

      {hasSearch ? (
        <div className="mt-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-white/45">
              {isLoading
                ? 'Searching...'
                : `${activeData?.meta.total ?? 0} result${activeData?.meta.total === 1 ? '' : 's'}`}
            </p>
            <p className="mt-1 text-sm text-white/65">
              Query: <span className="text-white">“{q}”</span>
              {activeData?.meta.category ? (
                <span className="text-white/55"> in {activeData.meta.category.name}</span>
              ) : null}
              {isFetching && !isLoading ? (
                <span className="text-cyan-300/75"> · refreshing</span>
              ) : null}
            </p>
          </div>

          {type === POSTS_TAB ? (
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55 md:flex">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300/80" />
              Ranked by Postgres full-text relevance
            </div>
          ) : null}
        </div>
      ) : null}

      {hasSearch && !isLoading && type === THREADS_TAB ? (
        <div className="mt-4 space-y-3">
          {threadQuery.data?.data.length ? (
            threadQuery.data.data.map((thread) => (
              <Link
                key={thread.id}
                to={`/t/${thread.id}`}
                className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-300/35 hover:bg-white/[0.05]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-200/85">
                    {thread.category.name}
                  </span>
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

                <h2 className="mt-3 text-xl font-medium text-white">{thread.title}</h2>
                <p className="mt-2 text-sm text-white/60">
                  By {thread.author.username} · {thread.viewCount} views
                </p>
              </Link>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
              <p className="text-lg text-white">No threads found</p>
              <p className="mt-2 text-sm text-white/55">
                Try a broader title or remove the category filter.
              </p>
            </div>
          )}
        </div>
      ) : null}

      {hasSearch && !isLoading && type === POSTS_TAB ? (
        <div className="mt-4 space-y-3">
          {postQuery.data?.data.length ? (
            postQuery.data.data.map((post: PostSearchResult) => (
              <Link
                key={post.id}
                to={`/t/${post.thread.id}#post-${post.id}`}
                className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-300/35 hover:bg-white/[0.05]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-200/85">
                      {post.category.name}
                    </span>
                    <span className="text-xs text-white/45">in {post.thread.title}</span>
                  </div>
                  <span className="text-xs text-white/35">rank {post.rank.toFixed(3)}</span>
                </div>

                <p className="mt-3 text-sm leading-7 text-white/80">
                  {renderHighlightedExcerpt(post.excerpt)}
                </p>

                <p className="mt-3 text-sm text-white/55">
                  By {post.author.username}
                </p>
              </Link>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
              <p className="text-lg text-white">No posts found</p>
              <p className="mt-2 text-sm text-white/55">
                Try another phrase, or switch back to thread search for broader matches.
              </p>
            </div>
          )}
        </div>
      ) : null}

      {hasSearch && totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-white/55">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={page <= 1}
              onClick={() =>
                updateSearchParams({
                  q,
                  type,
                  categoryId: normalizedCategoryId || undefined,
                  page: page - 1,
                })
              }
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() =>
                updateSearchParams({
                  q,
                  type,
                  categoryId: normalizedCategoryId || undefined,
                  page: page + 1,
                })
              }
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
