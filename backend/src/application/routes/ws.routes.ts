import { FastifyPluginAsync } from 'fastify';
import { WebSocket } from 'ws';
import { ConnectionManager } from '../../infrastructure/websocket/ConnectionManager';
import { INotificationRepository } from '../../domain/repositories/INotificationRepository';

const HEARTBEAT_INTERVAL_MS = 30_000;

type WsRoutesOptions = {
  connectionManager: ConnectionManager;
  notificationRepository: INotificationRepository;
};

export const wsRoutes: FastifyPluginAsync<WsRoutesOptions> = async (fastify, options) => {
  const { connectionManager, notificationRepository } = options;
  const heartbeatIntervals = new Map<WebSocket, NodeJS.Timeout>();

  fastify.get('/ws', { websocket: true }, (connection, request) => {
    const socket =
      typeof (connection as unknown as { socket?: WebSocket }).socket !== 'undefined'
        ? (connection as unknown as { socket: WebSocket }).socket
        : (connection as WebSocket | undefined);

    if (!socket) {
      return;
    }

    const closeUnauthorized = () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close(4001, 'Unauthorized');
      } else {
        socket.terminate();
      }
    };

    if (!request.cookies.accessToken) {
      closeUnauthorized();
      return;
    }

    void (async () => {
      try {
        await request.jwtVerify();
      } catch {
        closeUnauthorized();
        return;
      }

      const userId = request.user?.id as string | undefined;
      if (!userId) {
        closeUnauthorized();
        return;
      }

      connectionManager.add(userId, socket);

      const unread = await notificationRepository.countUnread(userId);
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'notification_count', count: unread }));
      }

      let isAlive = true;
      const interval = setInterval(() => {
        if (socket.readyState !== WebSocket.OPEN) return;
        if (!isAlive) {
          socket.terminate();
          return;
        }
        isAlive = false;
        socket.ping();
      }, HEARTBEAT_INTERVAL_MS);

      heartbeatIntervals.set(socket, interval);

      socket.on('pong', () => {
        isAlive = true;
      });

      const cleanup = () => {
        connectionManager.remove(userId, socket);
        const timer = heartbeatIntervals.get(socket);
        if (timer) {
          clearInterval(timer);
          heartbeatIntervals.delete(socket);
        }
      };

      socket.on('close', cleanup);
      socket.on('error', cleanup);
    })();
  });

  fastify.addHook('onClose', (_instance, done) => {
    heartbeatIntervals.forEach((interval) => clearInterval(interval));
    heartbeatIntervals.clear();
    done();
  });
};
