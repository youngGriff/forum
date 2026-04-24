import type { Server } from 'socket.io';
import { RealtimeMessage } from '../../domain/types/RealtimeMessage';
import { IRealtimeService } from '../../domain/services/IRealtimeService';

const MESSAGE_EVENT = 'message';

const USER_MESSAGES = [
  'notification.created',
  'notification.count.updated',
  'error.user',
] as const;

const THREAD_MESSAGES = [
  'post.created',
  'post.updated',
  'post.deleted',
  'thread.locked',
  'thread.unlocked',
  'thread.pinned',
  'thread.unpinned',
] as const;

export class SocketIoRealtimeService implements IRealtimeService {
  private io: Server | null = null;

  attachServer(io: Server) {
    this.io = io;
  }

  detachServer() {
    this.io = null;
  }

  static userRoom(userId: string) {
    return `user:${userId}`;
  }

  static threadRoom(threadId: string) {
    return `thread:${threadId}`;
  }

  async send(message: RealtimeMessage): Promise<void> {
    const { type } = message;

    if (USER_MESSAGES.includes(type as any)) {
      const payload = message.payload as { userId: string };
      this.emitToRoom(
        SocketIoRealtimeService.userRoom(payload.userId),
        message,
      );
      return;
    }

    if (THREAD_MESSAGES.includes(type as any)) {
      const payload = message.payload as { threadId: string };
      this.emitToRoom(
        SocketIoRealtimeService.threadRoom(payload.threadId),
        message,
      );
      return;
    }

    if (type === 'error.global') {
      this.io?.emit(MESSAGE_EVENT, message);
    }
  }

  private emitToRoom(room: string, message: RealtimeMessage) {
    this.io?.to(room).emit(MESSAGE_EVENT, message);
  }
}
