import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { notificationStore } from './notificationStore';
import { queryClient } from '../lib/queryClient';
import { queryKeys } from '../lib/queryKeys';
import { RealtimeClientMessage, RealtimeMessage } from '../api/types';

type WsState = {
  socket: Socket | null;
  joinedThreadIds: string[];
  status: 'disconnected' | 'connecting' | 'connected';
  connect: () => void;
  disconnect: () => void;
  joinThread: (threadId: string) => void;
  leaveThread: (threadId: string) => void;
};

const MESSAGE_EVENT = 'message';

const normalizeSocketUrl = (rawUrl?: string) => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return undefined;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol === 'ws:') {
      url.protocol = 'http:';
    }
    if (url.protocol === 'wss:') {
      url.protocol = 'https:';
    }
    url.pathname = '';
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return trimmed;
  }
};

const SOCKET_URL = normalizeSocketUrl(import.meta.env.VITE_SOCKET_URL ?? import.meta.env.VITE_WS_URL);

const emitClientMessage = (socket: Socket, message: RealtimeClientMessage) => {
  socket.emit(MESSAGE_EVENT, message);
};

const invalidateThread = (threadId: string) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(threadId) });
};

export const wsStore = create<WsState>((set, get) => ({
  socket: null,
  joinedThreadIds: [],
  status: 'disconnected',
  connect: () => {
    if (get().socket || !SOCKET_URL) return;
    set({ status: 'connecting' });
    const socket = io(SOCKET_URL, {
      autoConnect: false,
      withCredentials: true,
    });

    socket.on('connect', () => {
      set({ status: 'connected' });
      get().joinedThreadIds.forEach((threadId) => {
        emitClientMessage(socket, {
          type: 'thread.join',
          payload: {
            threadId,
          },
        });
      });
    });

    socket.on('disconnect', () => {
      set((state) => ({
        socket: state.socket,
        joinedThreadIds: state.joinedThreadIds,
        status: 'disconnected',
      }));
    });

    socket.on('connect_error', () => {
      set((state) => ({
        socket: state.socket,
        joinedThreadIds: state.joinedThreadIds,
        status: 'disconnected',
      }));
    });

    socket.on(MESSAGE_EVENT, (message: RealtimeMessage) => {
      switch (message.type) {
        case 'notification.count.updated':
          notificationStore.getState().setUnreadCount(message.payload.count);
          return;
        case 'notification.created':
          notificationStore.getState().incrementUnreadCount();
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
          return;
        case 'post.created':
        case 'post.updated':
        case 'post.deleted':
        case 'thread.locked':
        case 'thread.unlocked':
        case 'thread.pinned':
        case 'thread.unpinned':
          invalidateThread(message.payload.threadId);
          return;
        case 'error.user':
        case 'error.global':
          return;
      }
    });

    set({ socket, status: 'connecting' });
    socket.connect();
  },
  disconnect: () => {
    const socket = get().socket;
    if (socket) {
      socket.disconnect();
    }
    set({ socket: null, status: 'disconnected' });
  },
  joinThread: (threadId: string) => {
    const trimmedThreadId = threadId.trim();
    if (!trimmedThreadId) {
      return;
    }

    const joinedThreadIds = get().joinedThreadIds;
    if (joinedThreadIds.includes(trimmedThreadId)) {
      return;
    }

    set({
      joinedThreadIds: [...joinedThreadIds, trimmedThreadId],
    });

    const socket = get().socket;
    if (socket?.connected) {
      emitClientMessage(socket, {
        type: 'thread.join',
        payload: {
          threadId: trimmedThreadId,
        },
      });
    }
  },
  leaveThread: (threadId: string) => {
    const trimmedThreadId = threadId.trim();
    if (!trimmedThreadId) {
      return;
    }

    set({
      joinedThreadIds: get().joinedThreadIds.filter((value) => value !== trimmedThreadId),
    });

    const socket = get().socket;
    if (socket?.connected) {
      emitClientMessage(socket, {
        type: 'thread.leave',
        payload: {
          threadId: trimmedThreadId,
        },
      });
    }
  },
}));
