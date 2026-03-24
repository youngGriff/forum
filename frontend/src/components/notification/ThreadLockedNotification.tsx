import { Link } from 'react-router-dom';
import { NotificationContentProps } from './types';
import { buildThreadLink, getPayloadString, getTimeMeta } from './utils';

export const ThreadLockedNotification = ({ notification }: NotificationContentProps) => {
  const payload = notification.payload ?? {};
  const threadTitle = getPayloadString(payload, 'threadTitle') ?? 'This thread';
  const threadId = getPayloadString(payload, 'threadId');
  const link = buildThreadLink(threadId);

  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">Thread locked</p>
      <p className="mt-2 text-sm leading-6 text-white/82">
        {link ? (
          <Link className="text-cyan-200/95 hover:text-cyan-200" to={link}>
            "{threadTitle}" is now locked.
          </Link>
        ) : (
          `"${threadTitle}" is now locked.`
        )}
      </p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt)}</p>
    </>
  );
};
