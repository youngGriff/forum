import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { getPublicUserActivity } from '../api/users.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { PublicProfilePost, PublicProfileThread, PublicUserActivityType } from '../api/types';

const ALL_CATEGORIES = '__all__';

const formatDate = (value: string) =>
  new Date(value).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const PublicUserActivityPage = () => {
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const type = (searchParams.get('type') === 'posts' ? 'posts' : 'threads') as PublicUserActivityType;
  const categoryId = searchParams.get('categoryId') ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.users.activity(username ?? '', type, categoryId, page),
    queryFn: () =>
      getPublicUserActivity({
        username: username ?? '',
        type,
        categoryId: categoryId || undefined,
        page,
      }),
    enabled: Boolean(username),
  });

  const errorMessage = isError ? normalizeApiError(error).message : null;
  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.limit)) : 1;

  const updateParams = (next: Partial<{ type: PublicUserActivityType; categoryId: string; page: number }>) => {
    const updated = new URLSearchParams(searchParams);

    const nextType = next.type ?? type;
    const nextCategoryId = next.categoryId ?? categoryId;
    const nextPage = next.page ?? page;

    updated.set('type', nextType);

    if (nextCategoryId) {
      updated.set('categoryId', nextCategoryId);
    } else {
      updated.delete('categoryId');
    }

    if (nextPage > 1) {
      updated.set('page', String(nextPage));
    } else {
      updated.delete('page');
    }

    setSearchParams(updated);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {isLoading ? <p className="text-white/55">Loading activity...</p> : null}

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-300/20 bg-rose-500/10 p-6">
          <p className="text-lg font-medium text-rose-100">Could not load activity</p>
          <p className="mt-2 text-sm text-rose-100/80">{errorMessage}</p>
        </div>
      ) : null}

      {data ? (
        <>
          <section className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.15),_transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_90px_-45px_rgba(34,211,238,0.35)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">User activity</p>
                <h1 className="mt-2 text-3xl font-semibold text-white">
                  @{data.data.user.username}
                </h1>
                <p className="mt-2 text-sm text-white/60">
                  All public {type === 'threads' ? 'threads' : 'posts'} with filters and pagination.
                </p>
              </div>
              <div className="flex gap-3">
                <Link to={`/u/${data.data.user.username}`}>
                  <Button variant="secondary">Back to profile</Button>
                </Link>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={type === 'threads' ? 'default' : 'ghost'}
                  onClick={() => updateParams({ type: 'threads', page: 1 })}
                >
                  Threads
                </Button>
                <Button
                  type="button"
                  variant={type === 'posts' ? 'default' : 'ghost'}
                  onClick={() => updateParams({ type: 'posts', page: 1 })}
                >
                  Posts
                </Button>
              </div>

              <div className="flex w-full gap-3 lg:w-auto">
                <div className="min-w-[240px] flex-1">
                  <Select
                    value={categoryId || ALL_CATEGORIES}
                    onValueChange={(value) =>
                      updateParams({
                        categoryId: value === ALL_CATEGORIES ? '' : value,
                        page: 1,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                      {data.data.categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/65">
                  {data.meta.total} total
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              {type === 'threads'
                ? (data.data.items as PublicProfileThread[]).map((thread) => (
                    <Link
                      key={thread.id}
                      to={`/t/${thread.id}`}
                      className="rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/20 hover:bg-black/20"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                          {thread.category.name}
                        </span>
                        {thread.isPinned ? (
                          <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-[11px] text-cyan-200">
                            Pinned
                          </span>
                        ) : null}
                        {thread.isLocked ? (
                          <span className="rounded-full bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200">
                            Locked
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 text-lg font-medium text-white">{thread.title}</h3>
                      <p className="mt-3 text-xs text-white/50">
                        Updated {formatDate(thread.updatedAt)} · {thread.viewCount} views
                      </p>
                    </Link>
                  ))
                : (data.data.items as PublicProfilePost[]).map((post) => (
                    <Link
                      key={post.id}
                      to={`/t/${post.thread.id}#post-${post.id}`}
                      className="rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/20 hover:bg-black/20"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                          {post.category.name}
                        </span>
                        <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/55">
                          {formatDate(post.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-medium text-white">{post.thread.title}</h3>
                      <p className="mt-3 text-sm leading-6 text-white/70">{post.excerpt}</p>
                    </Link>
                  ))}
            </div>

            {data.meta.total === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
                <p className="text-sm text-white/70">
                  No {type === 'threads' ? 'threads' : 'posts'} match this view yet.
                </p>
              </div>
            ) : null}

            {totalPages > 1 ? (
              <div className="mt-6 flex items-center justify-between gap-4">
                <p className="text-sm text-white/55">
                  Page {data.meta.page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: page - 1 })}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={page >= totalPages}
                    onClick={() => updateParams({ page: page + 1 })}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
};
