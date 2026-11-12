import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';

let io: SocketIOServer | null = null;

export interface OccupancyUpdatedPayload {
  reason: string;
  trigger: 'MANUAL_ADMIN' | 'AUTOMATIC_SHIFT' | 'CRUD_UPDATE';
  occurredAt: string;
  details?: Record<string, unknown>;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN === '*' ? true : [env.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.emit('occupancy:connected', {
      message: 'Conectado ao Motor de Ocupação em Tempo Real da UNIFIO',
      timestamp: new Date().toISOString(),
    });
  });

  return io;
}

export function getSocketServer(): SocketIOServer | null {
  return io;
}

export function emitOccupancyUpdated(payload: OccupancyUpdatedPayload): void {
  if (!io) return;
  io.emit('occupancy:updated', payload);
}

