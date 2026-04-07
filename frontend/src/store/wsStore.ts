import { create } from 'zustand';
import { notificationStore } from './notificationStore';
import { queryClient } from '../lib/queryClient';
import { queryKeys } from '../lib/queryKeys';

type WsState = {
  socket: WebSocket | null;
  status: 'disconnected' | 'connecting' | 'connected';
  connect: () => void;
  disconnect: () => void;
};

const WS_URL = import.meta.env.VITE_WS_URL;

export const wsStore = create<WsState>((set, get) => ({
  socket: null,
  status: 'disconnected',
  connect: () => {
    if (get().socket || !WS_URL) return;
    set({ status: 'connecting' });
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => set({ status: 'connected', socket: ws });
    ws.onclose = () => set({ status: 'disconnected', socket: null });
    ws.onerror = () => set({ status: 'disconnected', socket: null });
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as {
          type: string;
          threadId?: string;
          count?: number;
        };
        if (message.type === 'notification_count' && typeof message.count === 'number') {
          notificationStore.getState().setUnreadCount(message.count);
          return;
        }
        if (message.type === 'new_post' && message.threadId) {
          notificationStore.getState().incrementUnreadCount();
          queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list(1) });
          queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(message.threadId) });
          return;
        }
        if (message.type === 'thread_locked' && message.threadId) {
          notificationStore.getState().incrementUnreadCount();
          queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list(1) });
          queryClient.invalidateQueries({ queryKey: queryKeys.threads.all(message.threadId) });
          return;
        }
        if (
          message.type === 'quote' ||
          message.type === 'mention' ||
          message.type === 'moderation' ||
          message.type === 'report_received' ||
          message.type === 'reaction' ||
          message.type === 'report_resolved'
        ) {
          notificationStore.getState().incrementUnreadCount();
          queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list(1) });
        }
      } catch {
        // ignore malformed messages
      }
    };
  },
  disconnect: () => {
    const socket = get().socket;
    if (socket) {
      socket.close(1000);
    }
    set({ socket: null, status: 'disconnected' });
  },
}));
