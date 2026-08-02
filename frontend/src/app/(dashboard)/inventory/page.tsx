'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Boxes, Layers } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { get, getList } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { useSocketEvent } from '@/hooks/use-realtime';
import type { InventoryItem, Product, StockMovement, Warehouse } from '@/types';

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tab, setTab] = useState<'stock' | 'movements'>('stock');

  const inventory = useQuery({
    queryKey: ['inventory', { page, search: debouncedSearch, warehouseId }],
    queryFn: () =>
      getList<InventoryItem>('/inventory', {
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        warehouseId: warehouseId || undefined
      })
  });

  const products = useQuery({
    queryKey: ['products', 'lookup'],
    queryFn: () => getList<Product>('/products', { page: 1, limit: 1000 })
  });

  const warehouses = useQuery({
    queryKey: ['warehouses', 'lookup'],
    queryFn: () => getList<Warehouse>('/warehouses', { page: 1, limit: 1000 })
  });

  const movements = useQuery({
    queryKey: ['inventory', 'movements', { page }],
    queryFn: () => getList<StockMovement>('/inventory/movements', { page, limit: 20 })
  });

  useSocketEvent('inventory:updated', useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['inventory'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  }, [queryClient]));

  const productMap = useMemo(
    () => new Map((products.data?.items ?? []).map((p) => [p._id, p])),
    [products.data]
  );
  const warehouseMap = useMemo(
    () => new Map((warehouses.data?.items ?? []).map((w) => [w._id, w])),
    [warehouses.data]
  );

  const handleSearch = () => setDebouncedSearch(search);

  const items = inventory.data?.items ?? [];
  const meta = inventory.data?.meta;

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Live stock levels, reservations and movement history"
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by product, SKU or barcode…"
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <Button variant="outline" onClick={handleSearch}>Search</Button>
        </div>
        <Select value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setPage(1); }} className="sm:w-52">
          <option value="">All warehouses</option>
          {(warehouses.data?.items ?? []).map((w) => (
            <option key={w._id} value={w._id}>{w.name}</option>
          ))}
        </Select>
      </div>

      <div className="mb-4 flex gap-2">
        <Button variant={tab === 'stock' ? 'default' : 'outline'} size="sm" onClick={() => setTab('stock')}>
          <Boxes className="mr-1.5 h-4 w-4" /> Stock
        </Button>
        <Button variant={tab === 'movements' ? 'default' : 'outline'} size="sm" onClick={() => setTab('movements')}>
          <Layers className="mr-1.5 h-4 w-4" /> Movements
        </Button>
      </div>

      {tab === 'stock' ? (
        <Card>
          <CardContent className="pt-6">
            {inventory.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : items.length === 0 ? (
              <EmptyState description="No stock records match your filters." />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Reserved</TableHead>
                      <TableHead className="text-right">Available</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => {
                      const product = productMap.get(String(item.productId));
                      const warehouse = warehouseMap.get(String(item.warehouseId));
                      const available = (item.quantity ?? 0) - (item.reservedQuantity ?? 0);
                      return (
                        <TableRow key={item._id}>
                          <TableCell className="font-medium">{product?.name ?? item.productId?.toString() ?? '-'}</TableCell>
                          <TableCell className="text-muted-foreground">{product?.sku ?? '-'}</TableCell>
                          <TableCell>{warehouse?.name ?? '-'}</TableCell>
                          <TableCell className="text-right">{formatNumber(item.quantity)}</TableCell>
                          <TableCell className="text-right text-amber-600">{formatNumber(item.reservedQuantity)}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={available <= 0 ? 'destructive' : 'success'}>{formatNumber(available)}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{item.location ?? '-'}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <Pagination meta={meta} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Stock Movements</CardTitle>
            <CardDescription>Audit trail of quantity changes across the warehouse</CardDescription>
          </CardHeader>
          <CardContent>
            {movements.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : (movements.data?.items ?? []).length === 0 ? (
              <EmptyState title="No movements" description="Stock movements will appear here as inventory changes." />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>When</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(movements.data?.items ?? []).map((m) => {
                      const product = m.productId
                        ? (m.productId as unknown as { name?: string; sku?: string })
                        : null;
                      return (
                        <TableRow key={m._id}>
                          <TableCell className="font-medium">{product?.name ?? '-'}</TableCell>
                          <TableCell><StatusBadge status={m.type} /></TableCell>
                          <TableCell className="text-right">{formatNumber(m.quantity)}</TableCell>
                          <TableCell className="text-right">{formatNumber(m.balanceAfter)}</TableCell>
                          <TableCell className="text-muted-foreground">{m.reference ?? '-'}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(m.createdAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <Pagination meta={movements.data?.meta} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
