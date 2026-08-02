'use client';

import { useEffect } from 'react';
import { connectSocket, disconnectSocket, getSocket, reconnectSocket } from '@/lib/socket';
import { getAccessToken, useAuthStore } from '@/stores/auth-store';

export function useRealtimeConnection() {
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (user) {
      connectSocket();
    } else {
      disconnectSocket();
    }
    return () => disconnectSocket();
  }, [user]);
}

export function useSocketEvent(event: string, handler: (payload: unknown) => void) {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }, [event, handler]);
}

export function useSocketConnected() {
  const user = useAuthStore((s) => s.user);
  const token = getAccessToken();
  const connected = !!user && !!token && !!getSocket()?.connected;

  return {
    connected,
    reconnect: () => {
      if (user) reconnectSocket();
    }
  };
}
