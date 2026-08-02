'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, ShoppingCart, X } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog } from '@/components/ui/dialog';
import { Alert } from '@/components/ui/alert';
import { useToast } from '@/components/ui/toast';
import { getList, post, del, ApiError } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { PurchaseOrder } from '@/types';

const itemSchema = z.object({
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1'),
  unitPrice: z.coerce.number().min(0, 'Non-negative')
});

const poSchema = z.object({
  orderNumber: z.string().min(3, 'Min 3 characters').max(50),
  supplierId: z.string().length(24, 'Select a supplier'),
  warehouseId: z.string().length(24, 'Select a warehouse'),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
  expectedArrival: z.string().optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal(''))
});

type POForm = z.infer<typeof poSchema>;

export default function PurchaseOrdersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const orders = useQuery({
    queryKey: ['purchase-orders', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<PurchaseOrder>('/purchase-orders', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['po-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/suppliers', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
      ]).then(([suppliers, warehouses, products]) => ({ suppliers, warehouses, products }))
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<POForm>({
    resolver: zodResolver(poSchema),
    defaultValues: { items: [{ productId: '', quantity: 1, unitPrice: 0 }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (values: POForm) =>
      post('/purchase-orders', {
        ...values,
        expectedArrival: values.expectedArrival || undefined,
        notes: values.notes || undefined
      }),
    onSuccess: () => {
      toast('Purchase order created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create purchase order')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/purchase-orders/${id}`),
    onSuccess: () => {
      toast('Purchase order deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete purchase order', 'error')
  });

  const items = orders.data?.items ?? [];
  const meta = orders.data?.meta;
  const supplierMap = new Map((lookups.data?.suppliers.items ?? []).map((s) => [s._id, s.name]));
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        description="Track inbound stock from suppliers"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Purchase Order
          </Button>
        }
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
            <EmptyState
              title="No purchase orders found"
              description="Create a purchase order to receive stock from suppliers."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Purchase Order</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{order.orderNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{supplierMap.get(String(order.supplierId)) ?? '-'}</TableCell>
                      <TableCell>{warehouseMap.get(String(order.warehouseId)) ?? '-'}</TableCell>
                      <TableCell className="text-right">{order.items?.length ?? 0}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(order.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{order.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(order._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setError(null); }}
        title="New Purchase Order"
        description="Create an inbound order from a supplier."
        className="max-w-2xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="po-number">Order number *</Label>
              <Input id="po-number" placeholder="PO-0001" {...register('orderNumber')} />
              {errors.orderNumber && <p className="text-xs text-destructive">{errors.orderNumber.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-supplier">Supplier *</Label>
              <Select id="po-supplier" defaultValue="" {...register('supplierId')}>
                <option value="">Select supplier</option>
                {(lookups.data?.suppliers.items ?? []).map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </Select>
              {errors.supplierId && <p className="text-xs text-destructive">{errors.supplierId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-warehouse">Warehouse *</Label>
              <Select id="po-warehouse" defaultValue="" {...register('warehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: '', quantity: 1, unitPrice: 0 })}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add item
              </Button>
            </div>
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-[1fr_90px_110px_36px] gap-2">
                <Select defaultValue="" {...register(`items.${index}.productId`)}>
                  <option value="">Select product</option>
                  {(lookups.data?.products.items ?? []).map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </Select>
                <Input type="number" min={1} placeholder="Qty" {...register(`items.${index}.quantity`)} />
                <Input type="number" min={0} step="0.01" placeholder="Price" {...register(`items.${index}.unitPrice`)} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => remove(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {errors.items && <p className="text-xs text-destructive">{errors.items.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="po-arrival">Expected arrival</Label>
              <Input id="po-arrival" type="datetime-local" {...register('expectedArrival')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-notes">Notes</Label>
              <Input id="po-notes" placeholder="Optional notes" {...register('notes')} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Purchase Order</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
