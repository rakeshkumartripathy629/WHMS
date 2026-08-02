'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, Warehouse as WarehouseIcon, Star } from 'lucide-react';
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
import type { Warehouse } from '@/types';

const warehouseSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  type: z.enum(['DISTRIBUTION', 'STORAGE', 'FULFILLMENT', 'CROSS_DOCK', 'COLD_STORAGE']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE']),
  description: z.string().max(1000).optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email('Invalid email').max(254).optional().or(z.literal('')),
  city: z.string().max(100).optional().or(z.literal('')),
  country: z.string().max(100).optional().or(z.literal(''))
});

type WarehouseForm = z.infer<typeof warehouseSchema>;

const STATUS_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  MAINTENANCE: 'warning'
};

export default function WarehousesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const warehouses = useQuery({
    queryKey: ['warehouses', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Warehouse>('/warehouses', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<WarehouseForm>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: { type: 'STORAGE', status: 'ACTIVE' }
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', type: 'STORAGE', status: 'ACTIVE', description: '', phone: '', email: '', city: '', country: '' });
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (warehouse: Warehouse) => {
    const extra = warehouse as Warehouse & { phone?: string; email?: string };
    setEditing(warehouse);
    reset({
      name: warehouse.name,
      type: (warehouse.type as WarehouseForm['type']) || 'STORAGE',
      status: (warehouse.status as WarehouseForm['status']) || 'ACTIVE',
      description: warehouse.location?.address ?? '',
      phone: extra.phone ?? '',
      email: extra.email ?? '',
      city: warehouse.location?.city ?? '',
      country: warehouse.location?.country ?? ''
    });
    setError(null);
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: WarehouseForm) => {
      const payload = {
        name: values.name,
        type: values.type,
        status: values.status,
        description: values.description || undefined,
        phone: values.phone || undefined,
        email: values.email || undefined,
        address: {
          city: values.city || undefined,
          country: values.country || undefined
        }
      };
      return editing ? patch(`/warehouses/${editing._id}`, payload) : post('/warehouses', payload);
    },
    onSuccess: () => {
      toast(editing ? 'Warehouse updated' : 'Warehouse created', 'success');
      setDialogOpen(false);
      setEditing(null);
      reset();
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to save warehouse')
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => patch(`/warehouses/${id}/default`),
    onSuccess: () => {
      toast('Warehouse set as default', 'success');
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to set default', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/warehouses/${id}`),
    onSuccess: () => {
      toast('Warehouse deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete warehouse', 'error')
  });

  const items = warehouses.data?.items ?? [];
  const meta = warehouses.data?.meta;

  return (
    <div>
      <PageHeader
        title="Warehouses"
        description="Manage storage locations and capacities"
        actions={
          <Button onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" /> New Warehouse
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name or code…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {warehouses.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No warehouses found"
              description="Create a warehouse to get started."
              action={<Button size="sm" onClick={openCreate}><Plus className="mr-1.5 h-4 w-4" /> New Warehouse</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Warehouse</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="w-28" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((warehouse) => (
                    <TableRow key={warehouse._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <WarehouseIcon className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <div>
                            <p className="flex items-center gap-1.5 font-medium">
                              {warehouse.name}
                              {warehouse.isDefault && (
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              )}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">{warehouse.code}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{warehouse.type}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {[warehouse.location?.city, warehouse.location?.country].filter(Boolean).join(', ') || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[warehouse.status] ?? 'secondary'}>{warehouse.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(warehouse.updatedAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {!warehouse.isDefault && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Set as default"
                              className="text-muted-foreground hover:text-amber-500"
                              onClick={() => setDefaultMutation.mutate(warehouse._id)}
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-primary"
                            onClick={() => openEdit(warehouse)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMutation.mutate(warehouse._id)}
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
        title={editing ? 'Edit Warehouse' : 'New Warehouse'}
        description={editing ? 'Update warehouse details.' : 'Add a storage location.'}
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => saveMutation.mutate(values))}>
          <div className="space-y-2">
            <Label htmlFor="wh-name">Name *</Label>
            <Input id="wh-name" placeholder="Main Distribution Center" {...register('name')} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wh-type">Type *</Label>
              <Select id="wh-type" defaultValue="" {...register('type')}>
                <option value="DISTRIBUTION">Distribution</option>
                <option value="STORAGE">Storage</option>
                <option value="FULFILLMENT">Fulfillment</option>
                <option value="CROSS_DOCK">Cross dock</option>
                <option value="COLD_STORAGE">Cold storage</option>
              </Select>
              {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="wh-status">Status *</Label>
              <Select id="wh-status" defaultValue="" {...register('status')}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="MAINTENANCE">Maintenance</option>
              </Select>
              {errors.status && <p className="text-xs text-destructive">{errors.status.message}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wh-city">City</Label>
              <Input id="wh-city" placeholder="Mumbai" {...register('city')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wh-country">Country</Label>
              <Input id="wh-country" placeholder="India" {...register('country')} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wh-phone">Phone</Label>
              <Input id="wh-phone" placeholder="+91 00000 00000" {...register('phone')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="wh-email">Email</Label>
              <Input id="wh-email" type="email" placeholder="ops@example.com" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="wh-desc">Description</Label>
            <Input id="wh-desc" placeholder="Optional description" {...register('description')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || saveMutation.isPending}>
              {editing ? 'Update Warehouse' : 'Create Warehouse'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
