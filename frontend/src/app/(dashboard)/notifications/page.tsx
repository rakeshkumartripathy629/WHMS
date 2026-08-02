'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellRing, CheckCheck, Trash2, Info, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { getList, post, patch, del, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { Notification } from '@/types';

const TYPE_META: Record<string, { icon: typeof Info; className: string }> = {
  INFO: { icon: Info, className: 'bg-primary/10 text-primary' },
  SUCCESS: { icon: CheckCircle2, className: 'bg-emerald-500/10 text-emerald-600' },
  WARNING: { icon: AlertTriangle, className: 'bg-amber-500/10 text-amber-600' },
  ERROR: { icon: XCircle, className: 'bg-destructive/10 text-destructive' }
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const notifications = useQuery({
    queryKey: ['notifications', { page, unreadOnly }],
    queryFn: () =>
      getList<Notification>('/notifications', {
        page,
        limit: 15,
        unreadOnly: unreadOnly || undefined
      })
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to update notification', 'error')
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => post('/notifications/mark-all-read'),
    onSuccess: () => {
      toast('All notifications marked as read', 'success');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to update notifications', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/notifications/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete notification', 'error')
  });

  const items = notifications.data?.items ?? [];
  const meta = notifications.data?.meta;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="System alerts and activity updates"
        actions={
          <>
            <Button variant="outline" onClick={() => setUnreadOnly((v) => !v)}>
              <BellRing className="mr-1.5 h-4 w-4" />
              {unreadOnly ? 'Showing unread only' : 'Show unread only'}
            </Button>
            <Button variant="outline" onClick={() => markAllReadMutation.mutate()}>
              <CheckCheck className="mr-1.5 h-4 w-4" /> Mark all read
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="pt-6">
          {notifications.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No notifications" description="You're all caught up." />
          ) : (
            <>
              <div className="divide-y">
                {items.map((notification) => {
                  const meta2 = TYPE_META[notification.type] ?? TYPE_META.INFO;
                  const Icon = meta2.icon;
                  return (
                    <div
                      key={notification._id}
                      className={`flex items-start gap-3 py-3 ${notification.isRead ? 'opacity-70' : ''}`}
                    >
                      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta2.className}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{notification.title}</p>
                          {!notification.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                          <span className="ml-auto shrink-0 text-xs text-muted-foreground">{formatDate(notification.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">{notification.message}</p>
                        <p className="mt-1 text-xs uppercase text-muted-foreground">{notification.channel}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {!notification.isRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Mark as read"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => markReadMutation.mutate(notification._id)}
                          >
                            <CheckCheck className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(notification._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
