import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import { Server, Socket } from 'socket.io';
import { ApplicationError } from '../../domain/ApplicationError';
import { INotificationRepository } from '../../domain/repositories/INotificationRepository';
import { IThreadRepository } from '../../domain/repositories/IThreadRepository';
import { RealtimeMessage } from '../../domain/types/RealtimeMessage';
import { env } from '../config/env';
import { SocketIoRealtimeService } from '../services/SocketIoRealtimeService';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';

const MESSAGE_EVENT = 'message';

type ClientRealtimeMessage =
  | {
      type: 'thread.join';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'thread.leave';
      payload: {
        threadId: string;
      };
    };

type SocketData = {
  userId: string | null;
};

type SocketIoPluginOptions = {
  notificationRepository: INotificationRepository;
  threadRepository: IThreadRepository;
  realtimeService: SocketIoRealtimeService;
};

const parseCookieHeader = (cookieHeader?: string) => {
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader.split(';').reduce<Record<string, string>>((cookies, chunk) => {
    const [rawKey, ...rawValueParts] = chunk.trim().split('=');
    if (!rawKey || rawValueParts.length === 0) {
      return cookies;
    }

    cookies[rawKey] = decodeURIComponent(rawValueParts.join('='));
    return cookies;
  }, {});
};

const isClientRealtimeMessage = (value: unknown): value is ClientRealtimeMessage => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const message = value as { type?: unknown; payload?: { threadId?: unknown } };
  return (
    (message.type === 'thread.join' || message.type === 'thread.leave') &&
    typeof message.payload?.threadId === 'string'
  );
};

const sendMessage = (socket: Socket, message: RealtimeMessage) => {
  socket.emit(MESSAGE_EVENT, message);
};

const handleClientMessage = async (
  socket: Socket<any, any, any, SocketData>,
  message: ClientRealtimeMessage,
  threadRepository: IThreadRepository,
) => {
  if (message.type === 'thread.leave') {
    await socket.leave(SocketIoRealtimeService.threadRoom(message.payload.threadId));
    return;
  }

  const thread = await threadRepository.findById(message.payload.threadId);
  if (!thread) {
    sendMessage(socket, {
      type: 'error.user',
      payload: {
        userId: socket.data.userId ?? 'anonymous',
        code: ApplicationError.NOT_FOUND,
        message: 'Thread not found',
      },
    });
    return;
  }

  await socket.join(SocketIoRealtimeService.threadRoom(thread.id));
};

const plugin: FastifyPluginAsync<SocketIoPluginOptions> = async (fastify, options) => {
  const io = new Server(fastify.server, {
    cors: {
      origin: env.frontendUrl,
      credentials: true,
    },
  });

  const pubClient = new Redis({
    host: env.redisHost,
    port: env.redisPort,
  });
  const subClient = pubClient.duplicate();

  pubClient.on('error', (err) => {
    fastify.log.error(err, 'Redis pubClient error');
  });

  subClient.on('error', (err) => {
    fastify.log.error(err, 'Redis subClient error');
  });

  io.adapter(createAdapter(pubClient, subClient));

  options.realtimeService.attachServer(io);

  io.use(async (socket, next) => {
    const cookies = parseCookieHeader(socket.handshake.headers.cookie);
    const accessToken = cookies.accessToken;

    if (!accessToken) {
      socket.data.userId = null;
      next();
      return;
    }

    try {
      const payload = await fastify.jwt.verify<{ id: string }>(accessToken);
      socket.data.userId = typeof payload.id === 'string' ? payload.id : null;
    } catch {
      socket.data.userId = null;
    }

    next();
  });

  io.on('connection', (socket: Socket<any, any, any, SocketData>) => {
    const userId = socket.data.userId;

    if (userId) {
      void socket.join(SocketIoRealtimeService.userRoom(userId));
      void options.notificationRepository.countUnread(userId).then((count) => {
        sendMessage(socket, {
          type: 'notification.count.updated',
          payload: {
            userId,
            count,
          },
        });
      });
    }

    socket.on(MESSAGE_EVENT, (value: unknown) => {
      if (!isClientRealtimeMessage(value)) {
        return;
      }

      void handleClientMessage(socket, value, options.threadRepository);
    });
  });

  fastify.addHook('onClose', (_instance, done) => {
    options.realtimeService.detachServer();
    pubClient.disconnect();
    subClient.disconnect();
    io.close(() => done());
  });
};

export const socketIoPlugin = fp(plugin, {
  name: 'socketio-plugin',
});
