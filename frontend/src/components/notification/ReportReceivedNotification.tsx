import { Link } from 'react-router-dom';
import { NotificationContentProps } from './types';
import { getPayloadString, getTimeMeta } from './utils';

export const ReportReceivedNotification = ({ notification }: NotificationContentProps) => {
  const payload = notification.payload ?? {};
  const threadTitle = getPayloadString(payload, 'threadTitle') ?? 'a thread';
  const reportId = getPayloadString(payload, 'reportId');
  const link = reportId ? `/moderation/reports/${reportId}` : null;

  return (
    <>
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">New report received</p>
      <p className="mt-2 text-sm leading-6 text-white/82">
        {link ? (
          <Link className="text-cyan-200/95 hover:text-cyan-200" to={link}>
            A new report was filed in "{threadTitle}".
          </Link>
        ) : (
          `A new report was filed in "${threadTitle}".`
        )}
      </p>
      <p className="mt-3 text-xs text-white/50">{getTimeMeta(notification.createdAt)}</p>
    </>
  );
};
