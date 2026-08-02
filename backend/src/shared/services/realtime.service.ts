import { Server as SocketServer, type ServerOptions } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { env } from '@config/env';
import { Logger } from '@config/logger';
import { UnauthorizedException } from '@core/exceptions/UnauthorizedException';

export const SOCKET_EVENTS = {
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  INVENTORY_UPDATED: 'inventory:updated',
  ORDER_UPDATED: 'order:updated',
  NOTIFICATION: 'notification:new',
  DASHBOARD: 'dashboard:update',
  WAREHOUSE_SCOPE: 'warehouse'
} as const;

export class SocketManager {
  private static instance: SocketManager | null = null;
  private io: SocketServer | null = null;

  static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager();
    }
    return SocketManager.instance;
  }

  get server(): SocketServer {
    if (!this.io) {
      throw new Error('Socket.io server not initialized');
    }
    return this.io;
  }

  initialize(httpServer: HttpServer): SocketServer {
    if (this.io) return this.io;

    this.io = new SocketServer(httpServer, {
      cors: {
        origin: env.isProduction
          ? env.security.corsWhitelist
          : true,
        credentials: true
      },
      pingInterval: 25000,
      pingTimeout: 20000,
      maxHttpBufferSize: 1e6
    } as Partial<ServerOptions>);

    this.io.use((socket, next) => {
      try {
        const token = (socket.handshake.auth?.token as string) ?? '';
        const payload = jwt.verify(token, env.jwt.accessSecret, {
          issuer: env.jwt.issuer,
          audience: env.jwt.audience
        }) as { sub: string; role: string; warehouseId?: string | null; sessionId: string };

        socket.data.userId = payload.sub;
        socket.data.role = payload.role;
        socket.data.warehouseId = payload.warehouseId ?? null;
        socket.data.sessionId = payload.sessionId;

        socket.join(`user:${payload.sub}`);
        if (payload.warehouseId) {
          socket.join(`warehouse:${payload.warehouseId}`);
        }
        if (payload.role === 'ADMIN') {
          socket.join('role:ADMIN');
        }

        next();
      } catch {
        next(new UnauthorizedException('Invalid socket token'));
      }
    });

    this.io.on(SOCKET_EVENTS.CONNECTION, (socket) => {
      Logger.info(`Socket connected: ${socket.id} user=${socket.data.userId}`);
      socket.on(SOCKET_EVENTS.DISCONNECT, () => {
        Logger.info(`Socket disconnected: ${socket.id}`);
      });
    });

    return this.io;
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    this.io?.to(`user:${userId}`).emit(event, payload);
  }

  emitToWarehouse(warehouseId: string, event: string, payload: unknown): void {
    this.io?.to(`warehouse:${warehouseId}`).emit(event, payload);
  }

  emitToAdmins(event: string, payload: unknown): void {
    this.io?.to('role:ADMIN').emit(event, payload);
  }

  broadcast(event: string, payload: unknown): void {
    this.io?.emit(event, payload);
  }
}

export const socketManager = SocketManager.getInstance();
