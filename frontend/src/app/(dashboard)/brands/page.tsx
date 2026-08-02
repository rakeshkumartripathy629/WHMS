'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, Tag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import type { Brand } from '@/types';

const brandSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  code: z.string().min(2, 'Code must be at least 2 characters').max(20).toUpperCase(),
  description: z.string().max(1000).optional().or(z.literal('')),
  website: z.string().url('Enter a valid URL').optional().or(z.literal(''))
});

type BrandForm = z.infer<typeof brandSchema>;

export default function BrandsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const brands = useQuery({
    queryKey: ['brands', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<Brand>('/brands', {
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
  } = useForm<BrandForm>({ resolver: zodResolver(brandSchema) });

  const createMutation = useMutation({
    mutationFn: (values: BrandForm) =>
      post('/brands', {
        name: values.name,
        code: values.code,
        description: values.description || undefined,
        website: values.website || undefined
      }),
    onSuccess: () => {
      toast('Brand created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['brands'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create brand')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/brands/${id}`),
    onSuccess: () => {
      toast('Brand deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['brands'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete brand', 'error')
  });

  const items = brands.data?.items ?? [];
  const meta = brands.data?.meta;

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Manage the brands attached to products"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Brand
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

          {brands.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No brands found"
              description="Create a brand to attach to products."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Brand</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brand</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Website</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((brand) => (
                    <TableRow key={brand._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Tag className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{brand.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{brand.code}</TableCell>
                      <TableCell className="max-w-[16rem] truncate text-muted-foreground">{brand.description ?? '-'}</TableCell>
                      <TableCell>
                        {brand.website ? (
                          <a href={brand.website} target="_blank" rel="noreferrer" className="text-primary hover:underline">{brand.website}</a>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={brand.isActive ? 'success' : 'secondary'}>
                          {brand.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(brand.updatedAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(brand._id)}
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
        title="New Brand"
        description="Create a product brand."
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="b-name">Name *</Label>
              <Input id="b-name" placeholder="Apple" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-code">Code *</Label>
              <Input id="b-code" placeholder="AAPL" {...register('code')} />
              {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="b-website">Website</Label>
            <Input id="b-website" placeholder="https://example.com" {...register('website')} />
            {errors.website && <p className="text-xs text-destructive">{errors.website.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="b-desc">Description</Label>
            <Input id="b-desc" placeholder="Optional description" {...register('description')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Brand</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
