'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, X, AlertTriangle, Eye } from 'lucide-react';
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
import { get, getList, post, del, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { DamageRecord } from '@/types';

const itemSchema = z.object({
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1'),
  reason: z.string().max(255).optional()
});

const damageSchema = z.object({
  damageNumber: z.string().min(3, 'Min 3 characters').max(50),
  warehouseId: z.string().length(24, 'Select a warehouse'),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
  notes: z.string().max(1000).optional().or(z.literal(''))
});

type DamageForm = z.infer<typeof damageSchema>;

export default function DamagesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewing, setViewing] = useState<DamageRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const damages = useQuery({
    queryKey: ['damages', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<DamageRecord>('/damages', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['damage-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
      ]).then(([warehouses, products]) => ({ warehouses, products }))
  });

  const productDetails = useQuery({
    queryKey: ['damage-products', viewing?._id],
    queryFn: async () => {
      if (!viewing) return [];
      const ids = (viewing.items ?? []).map((i) => String(i.productId)).filter(Boolean);
      const products = await Promise.all(
        ids.map((id) =>
          get<{ _id: string; name: string; sku: string }>(`/products/${id}`).catch(() => null)
        )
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
  } = useForm<DamageForm>({
    resolver: zodResolver(damageSchema),
    defaultValues: { items: [{ productId: '', quantity: 1, reason: '' }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (values: DamageForm) =>
      post('/damages', {
        ...values,
        notes: values.notes || undefined,
        items: values.items.map((i) => ({ ...i, reason: i.reason || undefined }))
      }),
    onSuccess: () => {
      toast('Damage record created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['damages'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create damage record')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/damages/${id}`),
    onSuccess: () => {
      toast('Damage record deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['damages'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete damage record', 'error')
  });

  const items = damages.data?.items ?? [];
  const meta = damages.data?.meta;
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));
  const productMap = new Map(
    [...(lookups.data?.products.items ?? []), ...(productDetails.data ?? [])].map((p) => [p._id, p])
  );

  return (
    <div>
      <PageHeader
        title="Damages"
        description="Record damaged goods written off from inventory"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Damage Record
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search damage number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {damages.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No damage records found"
              description="Record damaged goods to write them off from stock."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Damage Record</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Damage</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-20" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((damage) => (
                    <TableRow key={damage._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-destructive/10">
                            <AlertTriangle className="h-4 w-4 text-destructive" />
                          </span>
                          <span className="font-medium">{damage.damageNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{warehouseMap.get(String(damage.warehouseId)) ?? '-'}</TableCell>
                      <TableCell className="text-right">{damage.items?.length ?? 0}</TableCell>
                      <TableCell className="max-w-[16rem] truncate text-muted-foreground">{damage.notes ?? '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(damage.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View details"
                            className="text-muted-foreground hover:text-primary"
                            onClick={() => setViewing(damage)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMutation.mutate(damage._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
        title="New Damage Record"
        description="Write off damaged items from warehouse stock."
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="damage-number">Damage number *</Label>
              <Input id="damage-number" placeholder="DMG-0001" {...register('damageNumber')} />
              {errors.damageNumber && <p className="text-xs text-destructive">{errors.damageNumber.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="damage-warehouse">Warehouse *</Label>
              <Select id="damage-warehouse" defaultValue="" {...register('warehouseId')}>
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
              <Label>Damaged items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: '', quantity: 1, reason: '' })}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add item
              </Button>
            </div>
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-[1fr_90px_1fr_36px] gap-2">
                <Select defaultValue="" {...register(`items.${index}.productId`)}>
                  <option value="">Select product</option>
                  {(lookups.data?.products.items ?? []).map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </Select>
                <Input type="number" min={1} placeholder="Qty" {...register(`items.${index}.quantity`)} />
                <Input placeholder="Reason" {...register(`items.${index}.reason`)} />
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
            <Label htmlFor="damage-notes">Notes</Label>
            <Input id="damage-notes" placeholder="Optional notes" {...register('notes')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Record Damage</Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.damageNumber ?? ''}
        description="Damage record details"
        className="max-w-lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">Warehouse</p>
                <p className="font-medium">{warehouseMap.get(String(viewing.warehouseId)) ?? '-'}</p>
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
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(viewing.items ?? []).map((item, idx) => {
                  const product = productMap.get(String(item.productId));
                  return (
                    <TableRow key={idx}>
                      <TableCell>{product?.name ?? item.productId}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="destructive">{item.quantity}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{item.reason ?? '-'}</TableCell>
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
