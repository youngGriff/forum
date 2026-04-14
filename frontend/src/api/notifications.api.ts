import { api } from './client';
import { NotificationListResponse, NotificationPreferencesResponse, NotificationType } from './types';

export const getNotifications = async (page = 1) => {
  const { data } = await api.get<NotificationListResponse>('notifications', { params: { page, limit: 20 } });
  return data;
};

export const getUnreadCount = async () => {
  const { data } = await api.get('notifications/unread-count');
  return data;
};

export const getNotificationPreferences = async () => {
  const { data } = await api.get<NotificationPreferencesResponse>('notifications/preferences');
  return data;
};

export const updateNotificationPreferences = async (
  patch: Partial<NotificationPreferencesResponse['data']>,
) => {
  const { data } = await api.patch<NotificationPreferencesResponse>('notifications/preferences', patch);
  return data;
};

export const markAllRead = async () => {
  const { data } = await api.patch('notifications/read-all');
  return data;
};

export const markNotificationTypeRead = async (type: NotificationType) => {
  const { data } = await api.patch(`notifications/types/${type}/read`);
  return data;
};

export const markNotificationRead = async (id: string) => {
  const { data } = await api.patch(`notifications/${id}/read`);
  return data;
};

export const muteThreadNotifications = async (threadId: string) => {
  const { data } = await api.post(`notifications/muted-threads/${threadId}`);
  return data;
};

export const unmuteThreadNotifications = async (threadId: string) => {
  const { data } = await api.delete(`notifications/muted-threads/${threadId}`);
  return data;
};

export const muteCategoryNotifications = async (categoryId: string) => {
  const { data } = await api.post(`notifications/muted-categories/${categoryId}`);
  return data;
};

export const unmuteCategoryNotifications = async (categoryId: string) => {
  const { data } = await api.delete(`notifications/muted-categories/${categoryId}`);
  return data;
};
