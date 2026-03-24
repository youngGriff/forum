import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { NotificationCard } from '../components/notification/NotificationCard';
import { getNotifications, markAllRead, markNotificationRead } from '../api/notifications.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { notificationStore } from '../store/notificationStore';
import { Notification } from '../api/types';
import { getGroupLabel } from '../components/notification/utils';

const groupNotifications = (notifications: Notification[]) => {
  return notifications.reduce<Array<{ label: string; items: Notification[] }>>((groups, item) => {
    const label = getGroupLabel(item.createdAt);
    const currentGroup = groups[groups.length - 1];

    if (!currentGroup || currentGroup.label !== label) {
      groups.push({ label, items: [item] });
      return groups;
    }

    currentGroup.items.push(item);
    return groups;
  }, []);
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
  const groupedNotifications = groupNotifications(data?.data ?? []);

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

      <div className="mt-6 space-y-6">
        {data?.data.length ? null : !isLoading ? (
          <p className="text-sm text-white/60">No notifications yet.</p>
        ) : null}

        {groupedNotifications.map((group) => (
          <section key={group.label}>
            <p className="mb-3 text-xs uppercase tracking-[0.18em] text-cyan-300/75">
              {group.label}
            </p>
            <div className="space-y-3">
              {group.items.map((notification) => {
                return (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    isMarkingRead={markOneMutation.isPending}
                    onMarkRead={(notificationId) => markOneMutation.mutate(notificationId)}
                  />
                );
              })}
            </div>
          </section>
        ))}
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
