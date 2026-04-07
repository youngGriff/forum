import { Notification } from '../../api/types';
import { MentionNotification } from './MentionNotification';
import { ModerationNotification } from './ModerationNotification';
import { NewPostNotification } from './NewPostNotification';
import { QuoteNotification } from './QuoteNotification';
import { ReactionNotification } from './ReactionNotification';
import { ReportReceivedNotification } from './ReportReceivedNotification';
import { ReportResolvedNotification } from './ReportResolvedNotification';
import { ThreadLockedNotification } from './ThreadLockedNotification';
import { UnknownNotification } from './UnknownNotification';

type NotificationRendererProps = {
  notification: Notification;
};

export const NotificationRenderer = ({ notification }: NotificationRendererProps) => {
  switch (notification.type) {
    case 'new_post':
      return <NewPostNotification notification={notification} />;
    case 'thread_locked':
      return <ThreadLockedNotification notification={notification} />;
    case 'quote':
      return <QuoteNotification notification={notification} />;
    case 'mention':
      return <MentionNotification notification={notification} />;
    case 'moderation':
      return <ModerationNotification notification={notification} />;
    case 'report_received':
      return <ReportReceivedNotification notification={notification} />;
    case 'report_resolved':
      return <ReportResolvedNotification notification={notification} />;
    case 'reaction':
      return <ReactionNotification notification={notification} />;
    default:
      return <UnknownNotification notification={notification} />;
  }
};
