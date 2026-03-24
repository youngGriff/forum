import { Notification } from '../../api/types';
import { NotificationRenderer } from './NotificationRenderer';

type NotificationCardProps = {
  notification: Notification;
  isMarkingRead: boolean;
  onMarkRead: (notificationId: string) => void;
};

export const NotificationCard = ({
  notification,
  isMarkingRead,
  onMarkRead,
}: NotificationCardProps) => {
  return (
    <article
      className={`rounded-xl border p-4 ${
        notification.isRead ? 'border-white/10 bg-white/[0.03]' : 'border-cyan-300/30 bg-cyan-500/10'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <NotificationRenderer notification={notification} />
        </div>

        {!notification.isRead ? (
          <button
            type="button"
            onClick={() => onMarkRead(notification.id)}
            disabled={isMarkingRead}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Mark read
          </button>
        ) : null}
      </div>
    </article>
  );
};
