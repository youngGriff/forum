import { Link } from 'react-router-dom';
import { NotificationContentProps } from './types';
import { buildThreadLink, getPayloadString, getTimeMeta } from './utils';

export const QuoteNotification = ({ notification }: NotificationContentProps) => {
  const payload = notification.payload ?? {};
  const quotedByUsername = getPayloadString(payload, 'quotedByUsername') ?? 'Someone';
  const threadTitle = getPayloadString(payload, 'threadTitle') ?? 'a thread';
  const threadId = getPayloadString(payload, 'threadId');
  const postId = getPayloadString(payload, 'postId');
  const link = buildThreadLink(threadId, postId);

  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">Quote</p>
      <p className="mt-2 text-sm leading-6 text-white/82">
        {link ? (
          <Link className="text-cyan-200/95 hover:text-cyan-200" to={link}>
            {quotedByUsername} quoted you in "{threadTitle}".
          </Link>
        ) : (
          `${quotedByUsername} quoted you in "${threadTitle}".`
        )}
      </p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt)}</p>
    </>
  );
};
