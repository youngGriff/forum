import { NotificationPreferences, NotificationType } from '../types/NotificationPreferences';

export type FilterNotificationRecipientsInput = {
  userIds: string[];
  type: NotificationType;
  threadId?: string;
  categoryId?: string;
  respectThreadMute?: boolean;
  respectCategoryMute?: boolean;
};

export interface INotificationPreferencesRepository {
  getPreferences(userId: string): Promise<NotificationPreferences>;
  updatePreferences(
    userId: string,
    patch: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences>;
  muteThread(userId: string, threadId: string): Promise<void>;
  unmuteThread(userId: string, threadId: string): Promise<void>;
  isThreadMuted(userId: string, threadId: string): Promise<boolean>;
  muteCategory(userId: string, categoryId: string): Promise<void>;
  unmuteCategory(userId: string, categoryId: string): Promise<void>;
  isCategoryMuted(userId: string, categoryId: string): Promise<boolean>;
  filterEligibleRecipients(input: FilterNotificationRecipientsInput): Promise<string[]>;
}
