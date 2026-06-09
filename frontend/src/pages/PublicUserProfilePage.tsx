import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getPublicUserProfile } from '../api/users.api';
import { Button } from '../components/ui/button';
import { normalizeApiError } from '../lib/apiErrors';
import { getAvatarVariantUrl } from '../lib/avatar';
import { queryKeys } from '../lib/queryKeys';

const formatDate = (value: string) => new Date(value).toLocaleString();
const formatShortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
  });

export const PublicUserProfilePage = () => {
  const { username } = useParams();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.users.profile(username ?? ''),
    queryFn: () => getPublicUserProfile(username ?? ''),
    enabled: Boolean(username),
  });

  const profile = data?.data;
  const errorMessage = isError ? normalizeApiError(error).message : null;

  return (
    <div className="mx-auto max-w-5xl">
      {isLoading ? <p className="text-white/55">Loading profile...</p> : null}

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-300/20 bg-rose-500/10 p-6">
          <p className="text-lg font-medium text-rose-100">Could not load this profile</p>
          <p className="mt-2 text-sm text-rose-100/80">{errorMessage}</p>
        </div>
      ) : null}

      {profile ? (
        <>
          <section className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.15),_transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_90px_-45px_rgba(34,211,238,0.35)]">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                  {profile.user.avatar ? (
                    <img
                      src={
                        getAvatarVariantUrl(profile.user.avatar, 'preview') ??
                        getAvatarVariantUrl(profile.user.avatar, 'original') ??
                        undefined
                      }
                      alt={profile.user.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-cyan-400/10 text-3xl font-bold text-cyan-300">
                      {profile.user.username[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">
                    Public profile
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold text-white">
                    @{profile.user.username}
                  </h1>
                  <p className="mt-2 text-sm text-white/60">
                    Joined {formatDate(profile.user.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {profile.badges.isAdmin ? (
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-100">
                    Admin
                  </span>
                ) : null}
                {profile.badges.isModerator ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-medium text-white/80">
                    Moderator in {profile.badges.moderatorCategoryCount} categories
                  </span>
                ) : null}
                {!profile.badges.isAdmin && !profile.badges.isModerator ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-medium text-white/70">
                    Member
                  </span>
                ) : null}
              </div>
            </div>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Member since</p>
              <p className="mt-3 text-lg font-semibold text-white">
                {formatShortDate(profile.user.createdAt)}
              </p>
              <p className="mt-2 text-xs text-white/50">Still showing up for the conversation.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Threads</p>
              <p className="mt-3 text-3xl font-semibold text-white">{profile.stats.threadCount}</p>
              <p className="mt-2 text-xs text-white/50">Topics started by this member.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Posts</p>
              <p className="mt-3 text-3xl font-semibold text-white">{profile.stats.postCount}</p>
              <p className="mt-2 text-xs text-white/50">Replies and discussion touches.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Reactions received</p>
              <p className="mt-3 text-3xl font-semibold text-white">
                {profile.stats.reactionsReceived}
              </p>
              <p className="mt-2 text-xs text-white/50">Signals picked up from other members.</p>
            </div>
            <div className="rounded-2xl border border-cyan-300/15 bg-cyan-400/5 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-200/75">Karma</p>
              <p className="mt-3 text-3xl font-semibold text-cyan-100">{profile.stats.karma}</p>
              <p className="mt-2 text-xs text-cyan-100/60">
                Weighted from likes, hearts, fire, laughs, and thinking reactions.
              </p>
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
                  Reaction mix
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white">How the community reacts</h2>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {([
                ['like', 'Like'],
                ['heart', 'Heart'],
                ['fire', 'Fire'],
                ['thinking', 'Thinking'],
                ['laugh', 'Laugh'],
              ] as const).map(([type, label]) => (
                <div
                  key={type}
                  className="rounded-2xl border border-white/10 bg-black/10 p-4"
                >
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">{label}</p>
                  <p className="mt-3 text-2xl font-semibold text-white">
                    {profile.stats.reactionBreakdown[type]}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/u/${profile.user.username}/activity?type=threads`}>
              <Button>View all activity</Button>
            </Link>
            <Link to={`/u/${profile.user.username}/activity?type=posts`}>
              <Button variant="secondary">Jump to posts</Button>
            </Link>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
                    Recent threads
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">Started by them</h2>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
                  {profile.recentThreads.length}
                </span>
              </div>

              {profile.recentThreads.length > 0 ? (
                <div className="mt-6 grid gap-3">
                  {profile.recentThreads.map((thread) => (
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
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
                  <p className="text-sm text-white/70">No public threads yet.</p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
                    Recent posts
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">Latest replies</h2>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
                  {profile.recentPosts.length}
                </span>
              </div>

              {profile.recentPosts.length > 0 ? (
                <div className="mt-6 grid gap-3">
                  {profile.recentPosts.map((post) => (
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
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
                  <p className="text-sm text-white/70">No public posts yet.</p>
                </div>
              )}
            </section>
          </div>

          <div className="mt-6">
            <Link to="/search">
              <Button variant="secondary">Back to search</Button>
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
};
