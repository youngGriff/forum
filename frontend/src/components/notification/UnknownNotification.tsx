import { NotificationContentProps } from './types';
import { getTimeMeta } from './utils';

export const UnknownNotification = ({ notification }: NotificationContentProps) => {
  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">Notification</p>
      <p className="mt-2 text-sm leading-6 text-white/82">Open to view details.</p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt)}</p>
    </>
  );
};
