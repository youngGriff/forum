import { Notification } from '../../api/types';
import { Button } from '../ui/button';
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
          <Button
            type="button"
            variant="secondary"
            onClick={() => onMarkRead(notification.id)}
            disabled={isMarkingRead}
          >
            Mark read
          </Button>
        ) : null}
      </div>
    </article>
  );
};
