'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { get, getList } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useSocketEvent } from '@/hooks/use-realtime';
import type { SalesOrder } from '@/types';

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const orders = useQuery({
    queryKey: ['orders', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<SalesOrder>('/sales-orders', {
        page,
        limit: 15,
        orderNumber: debouncedSearch || undefined
      })
  });

  const customers = useQuery({
    queryKey: ['customers', 'lookup'],
    queryFn: () => getList<{ _id: string; name: string }>('/customers', { page: 1, limit: 1000 })
  });

  useSocketEvent(
    'order:updated',
    useCallback(() => queryClient.invalidateQueries({ queryKey: ['orders'] }), [queryClient])
  );

  const customerMap = useMemo(
    () => new Map((customers.data?.items ?? []).map((c) => [c._id, c.name])),
    [customers.data]
  );

  const items = orders.data?.items ?? [];
  const meta = orders.data?.meta;

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Sales orders, fulfilment status and payments"
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search order number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {orders.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No orders" description="Sales orders will appear here once placed." />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Placed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <ClipboardList className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{order.orderNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{customerMap.get(String(order.customerId)) ?? '-'}</TableCell>
                      <TableCell><StatusBadge status={order.status} /></TableCell>
                      <TableCell><StatusBadge status={order.paymentStatus} /></TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(order.totalAmount)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
