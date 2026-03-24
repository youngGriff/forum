import { Link } from 'react-router-dom';
import { NotificationContentProps } from './types';
import { buildThreadLink, getPayloadString, getTimeMeta } from './utils';

export const ReportResolvedNotification = ({ notification }: NotificationContentProps) => {
  const payload = notification.payload ?? {};
  const outcome = getPayloadString(payload, 'outcome');
  const threadTitle = getPayloadString(payload, 'threadTitle') ?? 'a thread';
  const threadId = getPayloadString(payload, 'threadId');
  const postId = getPayloadString(payload, 'postId');
  const link = buildThreadLink(threadId, postId);

  let message = `Your report in "${threadTitle}" was updated.`;
  if (outcome === 'resolved') {
    message = `Your report in "${threadTitle}" was resolved.`;
  } else if (outcome === 'dismissed') {
    message = `Your report in "${threadTitle}" was dismissed.`;
  }

  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">Report update</p>
      <p className="mt-2 text-sm leading-6 text-white/82">
        {link ? (
          <Link className="text-cyan-200/95 hover:text-cyan-200" to={link}>
            {message}
          </Link>
        ) : (
          message
        )}
      </p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt)}</p>
    </>
  );
};
