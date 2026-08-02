'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, Clock, Lock, RefreshCcw, X } from 'lucide-react';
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
import type { Reservation } from '@/types';

const itemSchema = z.object({
  productId: z.string().length(24, 'Select a product'),
  quantity: z.coerce.number().int().min(1, 'At least 1')
});

const reservationSchema = z.object({
  reservationNumber: z.string().min(3, 'Min 3 characters').max(50),
  warehouseId: z.string().length(24, 'Select a warehouse'),
  customerId: z.string().length(24).optional().or(z.literal('')),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
  expiresAt: z.string().optional().or(z.literal(''))
});

type ReservationForm = z.infer<typeof reservationSchema>;

const STATUS_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive' | 'default'> = {
  ACTIVE: 'success',
  FULFILLED: 'default',
  RELEASED: 'secondary',
  EXPIRED: 'destructive',
  CANCELLED: 'destructive'
};

export default function ReservationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reservations = useQuery({
    queryKey: ['reservations', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Reservation>('/reservations', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['reservation-lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string }>('/customers', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
      ]).then(([warehouses, customers, products]) => ({ warehouses, customers, products }))
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ReservationForm>({
    resolver: zodResolver(reservationSchema),
    defaultValues: { items: [{ productId: '', quantity: 1 }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (values: ReservationForm) =>
      post('/reservations', {
        ...values,
        customerId: values.customerId || undefined,
        expiresAt: values.expiresAt || undefined
      }),
    onSuccess: () => {
      toast('Reservation created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create reservation')
  });

  const releaseMutation = useMutation({
    mutationFn: (id: string) => post(`/reservations/${id}/release`),
    onSuccess: () => {
      toast('Reservation released', 'success');
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to release reservation', 'error')
  });

  const expireMutation = useMutation({
    mutationFn: () => post<{ expired: number }>('/reservations/expire-overdue'),
    onSuccess: (result: { expired: number } | undefined) => {
      toast(`Expired ${result?.expired ?? 0} reservation(s)`, 'success');
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to expire reservations', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/reservations/${id}`),
    onSuccess: () => {
      toast('Reservation deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete reservation', 'error')
  });

  const items = reservations.data?.items ?? [];
  const meta = reservations.data?.meta;
  const warehouseMap = new Map((lookups.data?.warehouses.items ?? []).map((w) => [w._id, w.name]));
  const customerMap = new Map((lookups.data?.customers.items ?? []).map((c) => [c._id, c.name]));

  return (
    <div>
      <PageHeader
        title="Reservations"
        description="Hold stock for orders; reservations expire automatically"
        actions={
          <>
            <Button variant="outline" onClick={() => expireMutation.mutate()} loading={expireMutation.isPending}>
              <RefreshCcw className="mr-1.5 h-4 w-4" /> Expire overdue
            </Button>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> New Reservation
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reservation number…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {reservations.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No reservations found"
              description="Create a reservation to hold stock."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Reservation</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reservation</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="w-20" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((reservation) => (
                    <TableRow key={reservation._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{reservation.reservationNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{warehouseMap.get(String(reservation.warehouseId)) ?? '-'}</TableCell>
                      <TableCell>{customerMap.get(String(reservation.customerId)) ?? '-'}</TableCell>
                      <TableCell className="text-right">{reservation.items?.length ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[reservation.status] ?? 'secondary'}>{reservation.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {reservation.expiresAt ? (
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDate(reservation.expiresAt)}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {reservation.status === 'ACTIVE' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Release stock"
                              className="text-muted-foreground hover:text-primary"
                              onClick={() => releaseMutation.mutate(reservation._id)}
                            >
                              <RefreshCcw className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMutation.mutate(reservation._id)}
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
        title="New Reservation"
        description="Hold available stock. Expires after 15 minutes by default."
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="res-number">Reservation number *</Label>
              <Input id="res-number" placeholder="RES-0001" {...register('reservationNumber')} />
              {errors.reservationNumber && <p className="text-xs text-destructive">{errors.reservationNumber.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-warehouse">Warehouse *</Label>
              <Select id="res-warehouse" defaultValue="" {...register('warehouseId')}>
                <option value="">Select warehouse</option>
                {(lookups.data?.warehouses.items ?? []).map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </Select>
              {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="res-customer">Customer</Label>
            <Select id="res-customer" defaultValue="" {...register('customerId')}>
              <option value="">None</option>
              {(lookups.data?.customers.items ?? []).map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </Select>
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
            <Label htmlFor="res-expiry">Expires at</Label>
            <Input id="res-expiry" type="datetime-local" {...register('expiresAt')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Reservation</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
