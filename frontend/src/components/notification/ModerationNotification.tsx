import { Link } from 'react-router-dom';
import { NotificationContentProps } from './types';
import { buildThreadLink, getPayloadString, getTimeMeta } from './utils';

export const ModerationNotification = ({ notification }: NotificationContentProps) => {
  const payload = notification.payload ?? {};
  const action = getPayloadString(payload, 'action');
  const reason = getPayloadString(payload, 'reason');
  const threadTitle = getPayloadString(payload, 'threadTitle');
  const threadId = getPayloadString(payload, 'threadId');
  const postId = getPayloadString(payload, 'postId');
  const expiresAt = getPayloadString(payload, 'expiresAt');
  const link = buildThreadLink(threadId, postId);

  let message = 'A moderation action affected your account.';
  if (action === 'banned') {
    message = reason ? `Your account was banned. Reason: ${reason}` : 'Your account was banned.';
  } else if (action === 'unbanned') {
    message = 'Your account ban was lifted.';
  } else if (action === 'post_deleted') {
    if (threadTitle && reason) {
      message = `Your post in "${threadTitle}" was removed. Reason: ${reason}`;
    } else if (threadTitle) {
      message = `Your post in "${threadTitle}" was removed.`;
    } else if (reason) {
      message = `Your post was removed. Reason: ${reason}`;
    } else {
      message = 'Your post was removed.';
    }
  }

  const extras = expiresAt ? [`Expires ${new Date(expiresAt).toLocaleString()}`] : [];

  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">Moderation update</p>
      <p className="mt-2 text-sm leading-6 text-white/82">
        {link && action === 'post_deleted' ? (
          <Link className="text-cyan-200/95 hover:text-cyan-200" to={link}>
            {message}
          </Link>
        ) : (
          message
        )}
      </p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt, extras)}</p>
    </>
  );
};
