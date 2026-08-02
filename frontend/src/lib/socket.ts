'use client';

import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from '@/stores/auth-store';

export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:5000';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket | null {
  const token = getAccessToken();
  if (!token) return null;

  if (socket && socket.connected) return socket;

  socket = io(WS_URL, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    auth: { token },
    reconnectionAttempts: 5
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function reconnectSocket() {
  disconnectSocket();
  connectSocket();
}
