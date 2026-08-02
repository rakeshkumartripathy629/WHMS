'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Menu, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { post } from '@/lib/api';
import { getRefreshToken, useAuthStore } from '@/stores/auth-store';
import { useSocketConnected } from '@/hooks/use-realtime';
import { disconnectSocket } from '@/lib/socket';
import { initials } from '@/lib/utils';

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const { connected } = useSocketConnected();

  const handleLogout = async () => {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await post('/auth/logout', { refreshToken });
      }
    } catch {
      // proceed with local cleanup regardless
    }
    disconnectSocket();
    clear();
    router.replace('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <Button variant="ghost" size="icon" onClick={onMenuClick} className="lg:hidden">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex flex-1 items-center justify-end gap-3">
        {connected ? (
          <span className="flex items-center gap-1.5 text-xs text-emerald-600">
            <Wifi className="h-3.5 w-3.5" /> Live
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <WifiOff className="h-3.5 w-3.5" /> Offline
          </span>
        )}

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {initials(user?.name)}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium leading-tight">{user?.name ?? 'User'}</p>
            <p className="text-xs text-muted-foreground">{user?.role ?? ''}</p>
          </div>
        </div>

        <Button variant="ghost" size="icon" onClick={handleLogout} title="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
