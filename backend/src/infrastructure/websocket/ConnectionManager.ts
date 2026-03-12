import { WebSocket } from 'ws';
import { WsMessage } from '../../domain/types/WsMessage';

export class ConnectionManager {
  private readonly connections = new Map<string, Set<WebSocket>>();

  add(userId: string, socket: WebSocket) {
    const existing = this.connections.get(userId);
    if (existing) {
      existing.add(socket);
      return;
    }
    this.connections.set(userId, new Set([socket]));
  }

  remove(userId: string, socket: WebSocket) {
    const existing = this.connections.get(userId);
    if (!existing) return;
    existing.delete(socket);
    if (existing.size === 0) {
      this.connections.delete(userId);
    }
  }

  send(userId: string, message: WsMessage) {
    const sockets = this.connections.get(userId);
    if (!sockets || sockets.size === 0) return;

    const payload = JSON.stringify(message);
    for (const socket of sockets) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(payload);
      }
    }
  }
}
