import { api } from './client';
import { NotificationListResponse } from './types';

export const getNotifications = async (page = 1) => {
  const { data } = await api.get<NotificationListResponse>('notifications', { params: { page, limit: 20 } });
  return data;
};

export const getUnreadCount = async () => {
  const { data } = await api.get('notifications/unread-count');
  return data;
};

export const markAllRead = async () => {
  const { data } = await api.patch('notifications/read-all');
  return data;
};

export const markNotificationRead = async (id: string) => {
  const { data } = await api.patch(`notifications/${id}/read`);
  return data;
};
