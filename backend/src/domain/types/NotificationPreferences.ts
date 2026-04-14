export type NotificationType =
  | 'new_post'
  | 'thread_locked'
  | 'quote'
  | 'mention'
  | 'moderation'
  | 'report_received'
  | 'report_resolved'
  | 'reaction';

export type NotificationPreferences = {
  newPost: boolean;
  threadLocked: boolean;
  quote: boolean;
  mention: boolean;
  moderation: boolean;
  reportReceived: boolean;
  reportResolved: boolean;
  reaction: boolean;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  newPost: true,
  threadLocked: true,
  quote: true,
  mention: true,
  moderation: true,
  reportReceived: true,
  reportResolved: true,
  reaction: true,
};
