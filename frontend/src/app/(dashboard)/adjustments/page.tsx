'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, SlidersHorizontal, CheckCircle2, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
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
import { getList, post, patch, del, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { Adjustment } from '@/types';

const adjustmentSchema = z.object({
  adjustmentNumber: z.string().min(3, 'Min 3 characters').max(50),
  warehouseId: z.string().length(24, 'Select a warehouse'),
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1'),
  type: z.enum(['PHYSICAL_COUNT', 'DAMAGE', 'EXPIRY', 'MANUAL', 'LOSS', 'FOUND']),
  reason: z.string().max(255).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal(''))
});

type AdjustmentForm = z.infer<typeof adjustmentSchema>;

const STATUS_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive' | 'default'> = {
  PENDING: 'warning',
  APPROVED: 'default',
  REJECTED: 'destructive',
  APPLIED: 'success',
  CANCELLED: 'destructive'
};

const TYPE_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'success'> = {
  DAMAGE: 'destructive',
  EXPIRY: 'destructive',
  LOSS: 'destructive',
  FOUND: 'success'
};

const SIGN_MAP: Record<string, 1 | -1> = {
  PHYSICAL_COUNT: 1,
  DAMAGE: -1,
  EXPIRY: -1,
  MANUAL: 1,
  LOSS: -1,
  FOUND: 1
};

export default function AdjustmentsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adjustments = useQuery({
    queryKey: ['adjustments', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Adjustment>('/adjustments', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['adjustment-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
      ]).then(([warehouses, products]) => ({ warehouses, products }))
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<AdjustmentForm>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { type: 'PHYSICAL_COUNT' }
  });

  const createMutation = useMutation({
    mutationFn: (values: AdjustmentForm) =>
      post('/adjustments', {
        ...values,
        reason: values.reason || undefined,
        notes: values.notes || undefined
      }),
    onSuccess: () => {
      toast('Adjustment created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create adjustment')
  });

  const updateStatus = (id: string, status: string) => {
    statusMutation.mutate({ id, status });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      patch(`/adjustments/${id}`, {
        status,
        approvedAt: status === 'APPROVED' || status === 'APPLIED' ? new Date().toISOString() : undefined
      }),
    onSuccess: (_data, variables) => {
      toast(`Adjustment ${variables.status === 'REJECTED' ? 'rejected' : variables.status === 'CANCELLED' ? 'cancelled' : 'moved to ' + variables.status}`, 'success');
      queryClient.invalidateQueries({ queryKey: ['adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to update adjustment', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/adjustments/${id}`),
    onSuccess: () => {
      toast('Adjustment deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['adjustments'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete adjustment', 'error')
  });

  const items = adjustments.data?.items ?? [];
  const meta = adjustments.data?.meta;
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));
  const productMap = new Map((lookups.data?.products.items ?? []).map((p) => [p._id, p]));

  return (
    <div>
      <PageHeader
        title="Adjustments"
        description="Correct stock levels with audited adjustments"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Adjustment
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search adjustment number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {adjustments.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No adjustments found"
              description="Create an adjustment to correct stock levels."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Adjustment</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Adjustment</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                    <TableHead className="w-16" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((adjustment) => {
                    const product = productMap.get(String(adjustment.productId));
                    const sign = SIGN_MAP[adjustment.type] ?? 1;
                    return (
                      <TableRow key={adjustment._id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                            </span>
                            <span className="font-medium">{adjustment.adjustmentNumber}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{product?.name ?? '-'}</p>
                          <p className="text-xs text-muted-foreground">{product?.sku ?? ''} · {warehouseMap.get(String(adjustment.warehouseId)) ?? '-'}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={TYPE_VARIANTS[adjustment.type] ?? 'default'}>{adjustment.type}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={sign > 0 ? 'text-emerald-600' : 'text-destructive'}>
                            {sign > 0 ? '+' : '-'}{adjustment.quantity}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANTS[adjustment.status] ?? 'secondary'}>{adjustment.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {adjustment.status === 'PENDING' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Approve"
                                  className="text-muted-foreground hover:text-emerald-600"
                                  onClick={() => updateStatus(adjustment._id, 'APPROVED')}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Reject"
                                  className="text-muted-foreground hover:text-destructive"
                                  onClick={() => updateStatus(adjustment._id, 'REJECTED')}
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            {adjustment.status === 'APPROVED' && (
                              <Button
                                variant="outline"
                                size="sm"
                                loading={statusMutation.isPending && statusMutation.variables?.id === adjustment._id}
                                onClick={() => updateStatus(adjustment._id, 'APPLIED')}
                              >
                                Apply
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMutation.mutate(adjustment._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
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

      <Dialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setError(null); }}
        title="New Adjustment"
        description="Correct stock levels for a product in a warehouse."
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="adj-number">Adjustment number *</Label>
              <Input id="adj-number" placeholder="ADJ-0001" {...register('adjustmentNumber')} />
              {errors.adjustmentNumber && <p className="text-xs text-destructive">{errors.adjustmentNumber.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="adj-type">Type *</Label>
              <Select id="adj-type" defaultValue="" {...register('type')}>
                <option value="PHYSICAL_COUNT">Physical count</option>
                <option value="MANUAL">Manual</option>
                <option value="DAMAGE">Damage</option>
                <option value="EXPIRY">Expiry</option>
                <option value="LOSS">Loss</option>
                <option value="FOUND">Found</option>
              </Select>
              {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="adj-warehouse">Warehouse *</Label>
              <Select id="adj-warehouse" defaultValue="" {...register('warehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="adj-product">Product *</Label>
              <Select id="adj-product" defaultValue="" {...register('productId')}>
                <option value="">Select product</option>
                {(lookups.data?.products.items ?? []).map((p) => (
                  <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                ))}
              </Select>
              {errors.productId && <p className="text-xs text-destructive">{errors.productId.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-quantity">Quantity *</Label>
            <Input id="adj-quantity" type="number" min={1} placeholder="e.g. 10" {...register('quantity')} />
            {errors.quantity && <p className="text-xs text-destructive">{errors.quantity.message}</p>}
            <p className="text-xs text-muted-foreground">
              DAMAGE / EXPIRY / LOSS reduce stock; FOUND / MANUAL / PHYSICAL_COUNT increase stock.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-reason">Reason</Label>
            <Input id="adj-reason" placeholder="Why is this adjustment needed?" {...register('reason')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-notes">Notes</Label>
            <Input id="adj-notes" placeholder="Optional notes" {...register('notes')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Adjustment</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
