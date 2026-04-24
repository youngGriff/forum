import type { Server } from 'socket.io';
import { NotificationType } from '../../domain/types/NotificationPreferences';
import { PostWithMeta } from '../../domain/types/PostWithMeta';
import { RealtimeMessage } from '../../domain/types/WsMessage';
import { IRealtimeService, PostDeletedRealtimeDTO } from '../../domain/services/IRealtimeService';

const MESSAGE_EVENT = 'message';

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

  async publishNotificationCreated(
    userId: string,
    notificationType: NotificationType,
  ): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.userRoom(userId), {
      type: 'notification.created',
      payload: {
        notificationType,
      },
    });
  }

  async publishPostCreated(threadId: string, post: PostWithMeta): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'post.created',
      payload: {
        threadId,
        post,
      },
    });
  }

  async publishPostUpdated(threadId: string, post: PostWithMeta): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'post.updated',
      payload: {
        threadId,
        post,
      },
    });
  }

  async publishPostDeleted(dto: PostDeletedRealtimeDTO): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(dto.threadId), {
      type: 'post.deleted',
      payload: dto,
    });
  }

  async publishThreadLocked(threadId: string): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'thread.locked',
      payload: {
        threadId,
      },
    });
  }

  async publishThreadUnlocked(threadId: string): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'thread.unlocked',
      payload: {
        threadId,
      },
    });
  }

  async publishThreadPinned(threadId: string): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'thread.pinned',
      payload: {
        threadId,
      },
    });
  }

  async publishThreadUnpinned(threadId: string): Promise<void> {
    this.emitToRoom(SocketIoRealtimeService.threadRoom(threadId), {
      type: 'thread.unpinned',
      payload: {
        threadId,
      },
    });
  }

  private emitToRoom(room: string, message: RealtimeMessage) {
    this.io?.to(room).emit(MESSAGE_EVENT, message);
  }
}
