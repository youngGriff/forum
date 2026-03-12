import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { getNotifications, markAllRead, markNotificationRead } from '../api/notifications.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { notificationStore } from '../store/notificationStore';
import { Notification } from '../api/types';

const getNotificationTitle = (notification: Notification) => {
  switch (notification.type) {
    case 'new_post':
      return 'New post in a thread you follow';
    case 'thread_locked':
      return 'Thread locked';
    case 'quote':
      return 'You were quoted';
    case 'moderation':
      return 'Moderation update';
    case 'report_received':
      return 'New report received';
    case 'report_resolved':
      return 'Your report was handled';
    case 'reaction':
      return 'New reaction on your post';
    default:
      return 'Notification';
  }
};

const getNotificationLink = (notification: Notification) => {
  const payload = notification.payload ?? {};
  const threadId = typeof payload.threadId === 'string' ? payload.threadId : null;
  const reportId = typeof payload.reportId === 'string' ? payload.reportId : null;

  if (reportId && (notification.type === 'report_received' || notification.type === 'report_resolved')) {
    return `/moderation/reports/${reportId}`;
  }
  if (threadId) {
    return `/t/${threadId}`;
  }
  return null;
};

const getNotificationMeta = (notification: Notification) => {
  const payload = notification.payload ?? {};
  if (notification.type === 'moderation') {
    const reason = typeof payload.reason === 'string' ? payload.reason : null;
    const expiresAt = typeof payload.expiresAt === 'string' ? payload.expiresAt : null;
    const action = typeof payload.action === 'string' ? payload.action : null;
    return [action, reason, expiresAt].filter(Boolean).join(' · ');
  }

  if (notification.type === 'report_resolved') {
    const outcome = typeof payload.outcome === 'string' ? payload.outcome : null;
    return outcome ? `Outcome: ${outcome}` : '';
  }

  const postId = typeof payload.postId === 'string' ? payload.postId : null;
  if (postId) {
    return `Post ${postId}`;
  }
  return '';
};

export const NotificationsPage = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.notifications.list(page),
    queryFn: () => getNotifications(page),
  });

  useEffect(() => {
    if (typeof data?.meta?.unreadCount === 'number') {
      notificationStore.getState().setUnreadCount(data.meta.unreadCount);
    }
  }, [data?.meta?.unreadCount]);

  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: async () => {
      notificationStore.getState().resetUnreadCount();
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const errorMessage = error ? normalizeApiError(error).message : null;
  const total = data?.meta.total ?? 0;
  const limit = data?.meta.limit ?? 20;
  const maxPage = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Notifications</h1>
          <p className="mt-2 text-white/70">Updates from threads and moderation actions.</p>
        </div>
        <button
          type="button"
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending}
          className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Mark all read
        </button>
      </div>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      <div className="mt-6 space-y-3">
        {data?.data.length ? null : !isLoading ? (
          <p className="text-sm text-white/60">No notifications yet.</p>
        ) : null}

        {data?.data.map((notification) => {
          const link = getNotificationLink(notification);
          const title = getNotificationTitle(notification);
          const meta = getNotificationMeta(notification);
          return (
            <article
              key={notification.id}
              className={`rounded-xl border p-4 ${
                notification.isRead
                  ? 'border-white/10 bg-white/[0.03]'
                  : 'border-cyan-300/30 bg-cyan-500/10'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-white/80">
                    {link ? (
                      <Link
                        className="text-cyan-200/90 hover:text-cyan-200"
                        to={link}
                      >
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </p>
                  {meta ? <p className="mt-2 text-sm text-white/70">{meta}</p> : null}
                  <p className="mt-3 text-xs text-white/50">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>

                {!notification.isRead ? (
                  <button
                    type="button"
                    onClick={() => markOneMutation.mutate(notification.id)}
                    disabled={markOneMutation.isPending}
                    className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {data?.meta ? (
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setSearchParams({ page: String(Math.max(1, page - 1)) })}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Prev
          </button>
          <p className="text-sm text-white/60">
            Page {page} / {maxPage} · {total} total
          </p>
          <button
            type="button"
            disabled={page >= maxPage}
            onClick={() => setSearchParams({ page: String(Math.min(maxPage, page + 1)) })}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
};
