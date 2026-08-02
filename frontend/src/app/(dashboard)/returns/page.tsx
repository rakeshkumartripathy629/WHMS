'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, Undo2, X } from 'lucide-react';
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
import { formatDate } from '@/lib/utils';
import type { ReturnRecord } from '@/types';

const REASONS = ['DAMAGED', 'WRONG_ITEM', 'DEFECTIVE', 'EXPIRED', 'NOT_AS_DESCRIBED', 'CUSTOMER_REJECTION', 'DUPLICATE', 'OTHER'];

const returnItemSchema = z.object({
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1'),
  reason: z.enum(REASONS as [string, ...string[]])
});

const returnSchema = z.object({
  returnNumber: z.string().min(3, 'Min 3 characters').max(50),
  salesOrderId: z.string().length(24, 'Select a sales order'),
  customerId: z.string().length(24, 'Select a customer'),
  warehouseId: z.string().length(24, 'Select a warehouse'),
  items: z.array(returnItemSchema).min(1, 'Add at least one item'),
  notes: z.string().max(1000).optional().or(z.literal(''))
});

type ReturnForm = z.infer<typeof returnSchema>;

export default function ReturnsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const returns = useQuery({
    queryKey: ['returns', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<ReturnRecord>('/returns', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['return-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/customers', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 }),
        getList<{ _id: string; orderNumber: string }>('/sales-orders', { page: 1, limit: 1000 })
      ]).then(([customers, warehouses, products, salesOrders]) => ({ customers, warehouses, products, salesOrders }))
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ReturnForm>({
    resolver: zodResolver(returnSchema),
    defaultValues: { items: [{ productId: '', quantity: 1, reason: 'DAMAGED' }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (values: ReturnForm) =>
      post('/returns', {
        ...values,
        notes: values.notes || undefined
      }),
    onSuccess: () => {
      toast('Return created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create return')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/returns/${id}`),
    onSuccess: () => {
      toast('Return deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete return', 'error')
  });

  const items = returns.data?.items ?? [];
  const meta = returns.data?.meta;
  const customerMap = new Map((lookups.data?.customers.items ?? []).map((c) => [c._id, c.name]));
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));

  return (
    <div>
      <PageHeader
        title="Returns"
        description="Process customer returns and restocking"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Return
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search return number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {returns.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No returns found"
              description="Create a return to process returned goods."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Return</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Return</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((record) => (
                    <TableRow key={record._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Undo2 className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{record.returnNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{customerMap.get(String(record.customerId)) ?? '-'}</TableCell>
                      <TableCell>{warehouseMap.get(String(record.warehouseId)) ?? '-'}</TableCell>
                      <TableCell className="text-right">{record.items?.length ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{record.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(record.createdAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(record._id)}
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
        title="New Return"
        description="Register a customer return."
        className="max-w-2xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="r-number">Return number *</Label>
              <Input id="r-number" placeholder="RET-0001" {...register('returnNumber')} />
              {errors.returnNumber && <p className="text-xs text-destructive">{errors.returnNumber.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-order">Sales order *</Label>
              <Select id="r-order" defaultValue="" {...register('salesOrderId')}>
                <option value="">Select order</option>
                {(lookups.data?.salesOrders.items ?? []).map((o) => (
                  <option key={o._id} value={o._id}>{o.orderNumber}</option>
                ))}
              </Select>
              {errors.salesOrderId && <p className="text-xs text-destructive">{errors.salesOrderId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-warehouse">Warehouse *</Label>
              <Select id="r-warehouse" defaultValue="" {...register('warehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="r-customer">Customer *</Label>
            <Select id="r-customer" defaultValue="" {...register('customerId')}>
              <option value="">Select customer</option>
              {(lookups.data?.customers.items ?? []).map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </Select>
            {errors.customerId && <p className="text-xs text-destructive">{errors.customerId.message}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: '', quantity: 1, reason: 'DAMAGED' })}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add item
              </Button>
            </div>
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-[1fr_90px_150px_36px] gap-2">
                <Select defaultValue="" {...register(`items.${index}.productId`)}>
                  <option value="">Select product</option>
                  {(lookups.data?.products.items ?? []).map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </Select>
                <Input type="number" min={1} placeholder="Qty" {...register(`items.${index}.quantity`)} />
                <Select defaultValue="DAMAGED" {...register(`items.${index}.reason`)}>
                  {REASONS.map((reason) => (
                    <option key={reason} value={reason}>{reason.replace(/_/g, ' ')}</option>
                  ))}
                </Select>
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
            <Label htmlFor="r-notes">Notes</Label>
            <Input id="r-notes" placeholder="Optional notes" {...register('notes')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Return</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
