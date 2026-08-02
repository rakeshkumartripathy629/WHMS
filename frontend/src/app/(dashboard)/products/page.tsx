'use client';

import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Package, Trash2 } from 'lucide-react';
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
import { get, getList, post, del, ApiError } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useSocketEvent } from '@/hooks/use-realtime';
import type { Product } from '@/types';

const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  sku: z.string().min(2, 'SKU must be at least 2 characters').max(50).toUpperCase(),
  barcode: z.string().max(50).optional().or(z.literal('')),
  description: z.string().max(1000).optional().or(z.literal('')),
  categoryId: z.string().length(24).optional().or(z.literal('')),
  brandId: z.string().length(24).optional().or(z.literal('')),
  supplierId: z.string().length(24).optional().or(z.literal('')),
  warehouseId: z.string().length(24).optional().or(z.literal('')),
  unitType: z.enum(['PIECE', 'BOX', 'CARTON', 'PALLET', 'KG', 'LITRE']).optional(),
  price: z.coerce.number().min(0).optional(),
  cost: z.coerce.number().min(0).optional()
});

type ProductForm = z.infer<typeof productSchema>;

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const products = useQuery({
    queryKey: ['products', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Product>('/products', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const lookups = useQuery({
    queryKey: ['lookups'],
    queryFn: () =>
      Promise.all([
        getList<{ _id: string; name: string }>('/categories', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string }>('/brands', { page: 1, limit: 1000 }),
        getList<{ _id: string; name: string }>('/suppliers', { page: 1, limit: 1000 })
      ]).then(([categories, brands, suppliers]) => ({ categories, brands, suppliers }))
  });

  useSocketEvent(
    'inventory:updated',
    useCallback(() => queryClient.invalidateQueries({ queryKey: ['products'] }), [queryClient])
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ProductForm>({ resolver: zodResolver(productSchema) });

  const createMutation = useMutation({
    mutationFn: (values: ProductForm) =>
      post('/products', {
        ...values,
        barcode: values.barcode || undefined,
        description: values.description || undefined,
        categoryId: values.categoryId || undefined,
        brandId: values.brandId || undefined,
        supplierId: values.supplierId || undefined,
        warehouseId: values.warehouseId || undefined
      }),
    onSuccess: () => {
      toast('Product created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create product')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/products/${id}`),
    onSuccess: () => {
      toast('Product deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete product', 'error')
  });

  const categoryMap = useMemo(
    () => new Map((lookups.data?.categories.items ?? []).map((c) => [c._id, c.name])),
    [lookups.data]
  );

  const items = products.data?.items ?? [];
  const meta = products.data?.meta;

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage the catalogue of SKUs sold and stocked"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Product
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name, SKU or barcode…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {products.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Create your first product to start stocking inventory."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Product</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((product) => (
                    <TableRow key={product._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Package className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{product.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{product.sku}</TableCell>
                      <TableCell>{categoryMap.get(String(product.categoryId)) ?? '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(product.cost)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(product.price)}</TableCell>
                      <TableCell>
                        <Badge variant={product.isActive ? 'success' : 'secondary'}>
                          {product.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(product.updatedAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(product._id)}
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
        title="New Product"
        description="Create a product and link it to the default warehouse."
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form
          className="space-y-4"
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
        >
          <div className="space-y-2">
            <Label htmlFor="p-name">Product name *</Label>
            <Input id="p-name" placeholder="e.g. Bluetooth Headphones" {...register('name')} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="p-sku">SKU *</Label>
              <Input id="p-sku" placeholder="HD-PRO-001" {...register('sku')} />
              {errors.sku && <p className="text-xs text-destructive">{errors.sku.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-barcode">Barcode</Label>
              <Input id="p-barcode" placeholder="Auto-generated if empty" {...register('barcode')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="p-category">Category</Label>
              <Select id="p-category" defaultValue="" {...register('categoryId')}>
                <option value="">None</option>
                {(lookups.data?.categories.items ?? []).map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-brand">Brand</Label>
              <Select id="p-brand" defaultValue="" {...register('brandId')}>
                <option value="">None</option>
                {(lookups.data?.brands.items ?? []).map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="p-cost">Cost (₹)</Label>
              <Input id="p-cost" type="number" step="0.01" min="0" {...register('cost')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-price">Price (₹)</Label>
              <Input id="p-price" type="number" step="0.01" min="0" {...register('price')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-unit">Unit</Label>
              <Select id="p-unit" defaultValue="PIECE" {...register('unitType')}>
                {['PIECE', 'BOX', 'CARTON', 'PALLET', 'KG', 'LITRE'].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Product</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
