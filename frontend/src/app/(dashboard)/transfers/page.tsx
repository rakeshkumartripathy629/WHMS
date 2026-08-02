'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, X, ArrowLeftRight, Eye } from 'lucide-react';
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
import { get, getList, post, patch, del, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { Transfer } from '@/types';

const itemSchema = z.object({
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1')
});

const transferSchema = z.object({
  transferNumber: z.string().min(3, 'Min 3 characters').max(50),
  sourceWarehouseId: z.string().length(24, 'Select source warehouse'),
  destinationWarehouseId: z.string().length(24, 'Select destination warehouse'),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
  notes: z.string().max(1000).optional().or(z.literal(''))
});

type TransferForm = z.infer<typeof transferSchema>;

const STATUS_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive' | 'default'> = {
  PENDING: 'warning',
  APPROVED: 'default',
  IN_TRANSIT: 'secondary',
  RECEIVED: 'success',
  PARTIALLY_RECEIVED: 'default',
  CANCELLED: 'destructive'
};

const NEXT_ACTIONS: Array<{ from: string[]; status: string; label: string }> = [
  { from: ['PENDING'], status: 'APPROVED', label: 'Approve' },
  { from: ['APPROVED'], status: 'IN_TRANSIT', label: 'Ship' },
  { from: ['IN_TRANSIT'], status: 'RECEIVED', label: 'Receive' },
  { from: ['PENDING', 'APPROVED', 'IN_TRANSIT'], status: 'CANCELLED', label: 'Cancel' }
];

export default function TransfersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewing, setViewing] = useState<Transfer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const transfers = useQuery({
    queryKey: ['transfers', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Transfer>('/transfers', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['transfer-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
      ]).then(([warehouses, products]) => ({ warehouses, products }))
  });

  const productDetails = useQuery({
    queryKey: ['transfer-products', viewing?._id],
    queryFn: async () => {
      if (!viewing) return [];
      const ids = (viewing.items ?? []).map((i) => String(i.productId)).filter(Boolean);
      const products = await Promise.all(
        ids.map((id) => get<{ _id: string; name: string; sku: string }>(`/products/${id}`).catch(() => null))
      );
      return products.filter(Boolean) as Array<{ _id: string; name: string; sku: string }>;
    },
    enabled: !!viewing
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<TransferForm>({
    resolver: zodResolver(transferSchema),
    defaultValues: { items: [{ productId: '', quantity: 1 }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (values: TransferForm) => post('/transfers', { ...values, notes: values.notes || undefined }),
    onSuccess: () => {
      toast('Transfer created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['transfers'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create transfer')
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      patch(`/transfers/${id}`, {
        status,
        shippedAt: status === 'IN_TRANSIT' ? new Date().toISOString() : undefined,
        receivedAt: status === 'RECEIVED' ? new Date().toISOString() : undefined
      }),
    onSuccess: (_data, variables) => {
      toast(`Transfer ${variables.status === 'CANCELLED' ? 'cancelled' : `moved to ${variables.status}`}`, 'success');
      queryClient.invalidateQueries({ queryKey: ['transfers'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to update transfer', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/transfers/${id}`),
    onSuccess: () => {
      toast('Transfer deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['transfers'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete transfer', 'error')
  });

  const items = transfers.data?.items ?? [];
  const meta = transfers.data?.meta;
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));
  const productMap = new Map(
    [...(lookups.data?.products.items ?? []), ...(productDetails.data ?? [])].map((p) => [p._id, p])
  );

  return (
    <div>
      <PageHeader
        title="Transfers"
        description="Move stock between warehouses"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Transfer
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transfer number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {transfers.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No transfers found"
              description="Create a transfer to move stock between warehouses."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Transfer</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transfer</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Shipped</TableHead>
                    <TableHead className="w-40">Actions</TableHead>
                    <TableHead className="w-16" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((transfer) => (
                    <TableRow key={transfer._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{transfer.transferNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[16rem]">
                        <p className="truncate">
                          {warehouseMap.get(String(transfer.sourceWarehouseId)) ?? '-'}
                          <span className="mx-1 text-muted-foreground">→</span>
                          {warehouseMap.get(String(transfer.destinationWarehouseId)) ?? '-'}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">{transfer.items?.length ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[transfer.status] ?? 'secondary'}>{transfer.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{transfer.shippedAt ? formatDate(transfer.shippedAt) : '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {NEXT_ACTIONS.filter((a) => a.from.includes(transfer.status)).map((a) => (
                            <Button
                              key={a.status}
                              variant="outline"
                              size="sm"
                              loading={statusMutation.isPending && statusMutation.variables?.id === transfer._id}
                              onClick={() => statusMutation.mutate({ id: transfer._id, status: a.status })}
                            >
                              {a.label}
                            </Button>
                          ))}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View details"
                            className="text-muted-foreground hover:text-primary"
                            onClick={() => setViewing(transfer)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(transfer._id)}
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
        title="New Transfer"
        description="Move stock from one warehouse to another."
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="space-y-2">
            <Label htmlFor="transfer-number">Transfer number *</Label>
            <Input id="transfer-number" placeholder="TRF-0001" {...register('transferNumber')} />
            {errors.transferNumber && <p className="text-xs text-destructive">{errors.transferNumber.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="transfer-source">Source warehouse *</Label>
              <Select id="transfer-source" defaultValue="" {...register('sourceWarehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.sourceWarehouseId && <p className="text-xs text-destructive">{errors.sourceWarehouseId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="transfer-destination">Destination warehouse *</Label>
              <Select id="transfer-destination" defaultValue="" {...register('destinationWarehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.destinationWarehouseId && <p className="text-xs text-destructive">{errors.destinationWarehouseId.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: '', quantity: 1 })}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add item
              </Button>
            </div>
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-[1fr_90px_36px] gap-2">
                <Select defaultValue="" {...register(`items.${index}.productId`)}>
                  <option value="">Select product</option>
                  {(lookups.data?.products.items ?? []).map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </Select>
                <Input type="number" min={1} placeholder="Qty" {...register(`items.${index}.quantity`)} />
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

          <div className="space-y-2">
            <Label htmlFor="transfer-notes">Notes</Label>
            <Input id="transfer-notes" placeholder="Optional notes" {...register('notes')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Transfer</Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.transferNumber ?? ''}
        description="Transfer details"
        className="max-w-lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">From</p>
                <p className="font-medium">{warehouseMap.get(String(viewing.sourceWarehouseId)) ?? '-'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">To</p>
                <p className="font-medium">{warehouseMap.get(String(viewing.destinationWarehouseId)) ?? '-'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge variant={STATUS_VARIANTS[viewing.status] ?? 'secondary'}>{viewing.status}</Badge>
              </div>
              <div>
                <p className="text-muted-foreground">Created</p>
                <p className="font-medium">{formatDate(viewing.createdAt)}</p>
              </div>
            </div>
            {viewing.notes && (
              <div>
                <p className="text-sm text-muted-foreground">Notes</p>
                <p className="text-sm">{viewing.notes}</p>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(viewing.items ?? []).map((item, idx) => {
                  const product = productMap.get(String(item.productId));
                  return (
                    <TableRow key={idx}>
                      <TableCell>{product?.name ?? item.productId}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Dialog>
    </div>
  );
}
