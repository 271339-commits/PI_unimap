import { io, Socket } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:3333';

export interface OccupancySocketEventPayload {
  reason: string;
  trigger: 'MANUAL_ADMIN' | 'AUTOMATIC_SHIFT' | 'CRUD_UPDATE';
  occurredAt: string;
  details?: Record<string, unknown>;
}

let socketInstance: Socket | null = null;

export function getSocketClient(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });
  }
  return socketInstance;
}

