import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { NotificationCard } from '../components/notification/NotificationCard';
import {
  getNotificationPreferences,
  getNotifications,
  markAllRead,
  markNotificationRead,
  markNotificationTypeRead,
  updateNotificationPreferences,
} from '../api/notifications.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { notificationStore } from '../store/notificationStore';
import { Notification, NotificationPreferences, NotificationType } from '../api/types';
import { getGroupLabel } from '../components/notification/utils';
import { Button } from '../components/ui/button';

const NOTIFICATION_PREFERENCE_ITEMS: Array<{
  key: keyof NotificationPreferences;
  type: NotificationType;
  title: string;
  description: string;
}> = [
  {
    key: 'newPost',
    type: 'new_post',
    title: 'New posts',
    description: 'Replies and new activity from followed discussions.',
  },
  {
    key: 'threadLocked',
    type: 'thread_locked',
    title: 'Thread lock events',
    description: 'When a thread you follow gets locked.',
  },
  {
    key: 'quote',
    type: 'quote',
    title: 'Quotes',
    description: 'When someone quotes one of your posts.',
  },
  {
    key: 'mention',
    type: 'mention',
    title: 'Mentions',
    description: 'When someone mentions your username in a post.',
  },
  {
    key: 'reaction',
    type: 'reaction',
    title: 'Reactions',
    description: 'Reactions added to your posts.',
  },
  {
    key: 'reportResolved',
    type: 'report_resolved',
    title: 'Report outcomes',
    description: 'When a report you filed gets resolved or dismissed.',
  },
  {
    key: 'reportReceived',
    type: 'report_received',
    title: 'Moderator intake',
    description: 'New reports in categories you moderate.',
  },
  {
    key: 'moderation',
    type: 'moderation',
    title: 'Moderation actions',
    description: 'Bans, unbans, and post removals that affect your account.',
  },
];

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
  const preferencesQuery = useQuery({
    queryKey: queryKeys.notifications.preferences(),
    queryFn: getNotificationPreferences,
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
  const markTypeMutation = useMutation({
    mutationFn: markNotificationTypeRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
  const preferenceMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) => updateNotificationPreferences(patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications.preferences() });
    },
  });

  const errorMessage = error ? normalizeApiError(error).message : null;
  const total = data?.meta.total ?? 0;
  const limit = data?.meta.limit ?? 20;
  const maxPage = Math.max(1, Math.ceil(total / limit));
  const groupedNotifications = groupNotifications(data?.data ?? []);
  const visibleTypes = Array.from(new Set((data?.data ?? []).map((item) => item.type)));
  const preferences = preferencesQuery.data?.data;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Notifications</h1>
          <p className="mt-2 text-white/70">Updates from threads and moderation actions.</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending}
        >
          Mark all read
        </Button>
      </div>

      {preferences ? (
        <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Preferences</h2>
              <p className="mt-2 text-sm text-white/60">
                Choose which kinds of updates reach your inbox.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            {NOTIFICATION_PREFERENCE_ITEMS.map((item) => (
              <div
                key={item.key}
                className="rounded-2xl border border-white/10 bg-black/10 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">{item.title}</p>
                    <p className="mt-1 text-sm text-white/60">{item.description}</p>
                  </div>
                  <Button
                    type="button"
                    variant={preferences[item.key] ? 'default' : 'secondary'}
                    disabled={preferenceMutation.isPending}
                    onClick={() =>
                      preferenceMutation.mutate({
                        [item.key]: !preferences[item.key],
                      })
                    }
                  >
                    {preferences[item.key] ? 'On' : 'Muted'}
                  </Button>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-white/45">Need a quick cleanup for this type?</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={markTypeMutation.isPending}
                    onClick={() => markTypeMutation.mutate(item.type)}
                  >
                    Mark read
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      {visibleTypes.length > 0 ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {visibleTypes.map((type) => (
            <Button
              key={type}
              type="button"
              variant="secondary"
              size="sm"
              disabled={markTypeMutation.isPending}
              onClick={() => markTypeMutation.mutate(type)}
            >
              Mark {type.replaceAll('_', ' ')} read
            </Button>
          ))}
        </div>
      ) : null}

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
          <Button
            type="button"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setSearchParams({ page: String(Math.max(1, page - 1)) })}
          >
            Prev
          </Button>
          <p className="text-sm text-white/60">
            Page {page} / {maxPage} · {total} total
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={page >= maxPage}
            onClick={() => setSearchParams({ page: String(Math.min(maxPage, page + 1)) })}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
};
