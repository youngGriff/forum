import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Flame, FolderKanban, MessageSquareText, Sparkles } from 'lucide-react';
import { getForumHome } from '../api/threads.api';
import { queryKeys } from '../lib/queryKeys';

const formatDate = (value: string) =>
  new Date(value).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

const timeAgo = (value: string) => {
  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / 60000));

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

export const HomePage = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.home.forum(),
    queryFn: getForumHome,
  });

  const home = data?.data;

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.2),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(251,191,36,0.12),_transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 shadow-[0_32px_90px_-55px_rgba(34,211,238,0.55)]">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80">Forum home</p>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              The pulse of the forum, all in one place
            </h1>
            <p className="mt-3 text-sm leading-6 text-white/65 sm:text-base">
              Jump into the freshest discussions, see what is trending, and keep an eye on the
              categories carrying the most energy today.
            </p>
          </div>
          {home ? (
            <p className="text-sm text-white/45">
              Snapshot generated {formatDate(home.stats.generatedAt)}
            </p>
          ) : null}
        </div>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-white/55">
          Loading the latest forum snapshot...
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-300/20 bg-red-500/10 p-6 text-red-200">
          We could not load the forum home right now. Please try again in a moment.
        </div>
      ) : null}

      {home ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-cyan-300/15 bg-cyan-400/10 p-5">
              <div className="flex items-center gap-3 text-cyan-100">
                <MessageSquareText className="h-5 w-5" />
                <p className="text-sm font-medium">Threads today</p>
              </div>
              <p className="mt-4 text-3xl font-semibold text-white">{home.stats.threadsToday}</p>
              <p className="mt-2 text-sm text-cyan-100/70">New conversations opened today.</p>
            </div>

            <div className="rounded-2xl border border-amber-300/15 bg-amber-400/10 p-5">
              <div className="flex items-center gap-3 text-amber-100">
                <Flame className="h-5 w-5" />
                <p className="text-sm font-medium">Posts today</p>
              </div>
              <p className="mt-4 text-3xl font-semibold text-white">{home.stats.postsToday}</p>
              <p className="mt-2 text-sm text-amber-100/70">Replies and updates across the board.</p>
            </div>

            <div className="rounded-2xl border border-emerald-300/15 bg-emerald-400/10 p-5">
              <div className="flex items-center gap-3 text-emerald-100">
                <FolderKanban className="h-5 w-5" />
                <p className="text-sm font-medium">Active categories</p>
              </div>
              <p className="mt-4 text-3xl font-semibold text-white">
                {home.stats.activeCategoriesToday}
              </p>
              <p className="mt-2 text-sm text-emerald-100/70">
                Categories with live activity today.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <div className="flex items-center gap-3 text-white/75">
                <Sparkles className="h-5 w-5" />
                <p className="text-sm font-medium">Total categories</p>
              </div>
              <p className="mt-4 text-3xl font-semibold text-white">{home.stats.totalCategories}</p>
              <p className="mt-2 text-sm text-white/55">Your full set of discussion hubs.</p>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">
                  Pinned categories
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Start from the anchors</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/65">
                {home.pinnedCategories.length} featured
              </span>
            </div>

            {home.pinnedCategories.length > 0 ? (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {home.pinnedCategories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/c/${category.slug}`}
                    className="group rounded-2xl border border-white/10 bg-black/10 p-5 transition hover:border-cyan-300/25 hover:bg-black/20"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-medium text-white transition group-hover:text-cyan-200">
                          {category.name}
                        </h3>
                        <p className="mt-3 text-sm leading-6 text-white/65">
                          {category.description}
                        </p>
                      </div>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/65">
                        {category.threadCount} threads
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-white/60">
                No categories yet. Add a few spaces and the home page will start to breathe.
              </div>
            )}
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">
                    Recent threads
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">Fresh movement</h2>
                </div>
              </div>

              {home.recentThreads.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {home.recentThreads.map((thread) => (
                    <Link
                      key={thread.id}
                      to={`/t/${thread.id}`}
                      className="block rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/25 hover:bg-black/20"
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
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                        <span>@{thread.author.username}</span>
                        <span>{thread.viewCount} views</span>
                        <span>Updated {timeAgo(thread.updatedAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-white/60">
                  No recent threads yet. The next thread created will land here.
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-amber-300/80">
                    Trending now
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">Conversations with heat</h2>
                </div>
              </div>

              {home.trendingThreads.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {home.trendingThreads.map((thread, index) => (
                    <Link
                      key={thread.id}
                      to={`/t/${thread.id}`}
                      className="block rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-amber-300/25 hover:bg-black/20"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200">
                              #{index + 1} trending
                            </span>
                            <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                              {thread.category.name}
                            </span>
                          </div>
                          <h3 className="mt-3 truncate text-lg font-medium text-white">
                            {thread.title}
                          </h3>
                        </div>
                        <div className="text-right text-xs text-white/50">
                          <p>{thread.viewCount} views</p>
                          <p className="mt-1">{timeAgo(thread.updatedAt)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                        <span>@{thread.author.username}</span>
                        <span>Created {formatDate(thread.createdAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5 text-sm text-white/60">
                  Trending threads will appear once the forum has enough fresh movement.
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
};
