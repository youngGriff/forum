import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAccountSubscriptions } from '../../api/auth.api';
import { normalizeApiError } from '../../lib/apiErrors';
import { queryKeys } from '../../lib/queryKeys';

const formatDate = (value: string | null) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString();
};

export const ThreadSubscriptionsSection = () => {
  const {
    data: subscriptionsData,
    isLoading: isLoadingSubscriptions,
    error: subscriptionsError,
  } = useQuery({
    queryKey: queryKeys.account.subscriptions(30),
    queryFn: () => getAccountSubscriptions(30),
  });

  const subscriptions = subscriptionsData?.data ?? [];
  const subscriptionsErrorMessage = subscriptionsError
    ? normalizeApiError(subscriptionsError).message
    : null;

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
            Thread subscriptions
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Threads you follow</h2>
          <p className="mt-2 text-sm text-white/60">
            Quick jumps into the conversations you asked to keep an eye on.
          </p>
        </div>
        {subscriptions.length > 0 ? (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
            {subscriptions.length} tracked
          </span>
        ) : null}
      </div>

      {isLoadingSubscriptions ? (
        <p className="mt-6 text-white/55">Loading subscriptions...</p>
      ) : null}
      {subscriptionsErrorMessage ? (
        <p className="mt-6 text-sm text-red-400">{subscriptionsErrorMessage}</p>
      ) : null}

      {subscriptions.length > 0 ? (
        <div className="mt-6 grid gap-3">
          {subscriptions.map((thread) => (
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
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                <span>Author: @{thread.author.username}</span>
                <span>Views: {thread.viewCount}</span>
                <span>Followed: {formatDate(thread.subscribedAt)}</span>
                <span>Updated: {formatDate(thread.updatedAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : !isLoadingSubscriptions ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
          <p className="text-sm text-white/70">You are not following any threads yet.</p>
          <p className="mt-2 text-sm text-white/50">
            Open a thread and use the follow button to keep it in your list.
          </p>
        </div>
      ) : null}
    </section>
  );
};
