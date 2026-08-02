'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Truck } from 'lucide-react';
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
import { get, getList, post, ApiError } from '@/lib/api';

const supplierSchema = z.object({
  companyName: z.string().min(2, 'Company name is required').max(200),
  contactName: z.string().max(100).optional().or(z.literal('')),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().max(20).optional().or(z.literal('')),
  city: z.string().max(100).optional().or(z.literal('')),
  country: z.string().max(100).optional().or(z.literal(''))
});

type SupplierForm = z.infer<typeof supplierSchema>;

interface Supplier {
  _id: string;
  companyName: string;
  contactName?: string | null;
  email: string;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  isActive: boolean;
}

interface SupplierResponse {
  items: Supplier[];
}

export default function SuppliersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suppliers = useQuery({
    queryKey: ['suppliers', { page }],
    queryFn: () => getList<Supplier>('/suppliers', { page, limit: 15 })
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<SupplierForm>({ resolver: zodResolver(supplierSchema) });

  const createMutation = useMutation({
    mutationFn: (values: SupplierForm) =>
      post('/suppliers', {
        ...values,
        contactName: values.contactName || undefined,
        phone: values.phone || undefined,
        city: values.city || undefined,
        country: values.country || undefined
      }),
    onSuccess: () => {
      toast('Supplier created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create supplier')
  });

  const items = suppliers.data?.items ?? [];
  const meta = suppliers.data?.meta;

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Vendors that supply products to your warehouses"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Supplier
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          {suppliers.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No suppliers"
              description="Add your first vendor to track purchasing."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New Supplier</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((s) => (
                    <TableRow key={s._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Truck className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="font-medium">{s.companyName}</span>
                        </div>
                      </TableCell>
                      <TableCell>{s.contactName ?? '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{s.email}</TableCell>
                      <TableCell>{s.phone ?? '-'}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {[s.city, s.country].filter(Boolean).join(', ') || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.isActive ? 'success' : 'secondary'}>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </Badge>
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
        title="New Supplier"
        description="Register a vendor for purchasing."
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((v) => createMutation.mutate(v))}>
          <div className="space-y-2">
            <Label htmlFor="s-company">Company name *</Label>
            <Input id="s-company" placeholder="e.g. Global Supply Co." {...register('companyName')} />
            {errors.companyName && <p className="text-xs text-destructive">{errors.companyName.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-contact">Contact name</Label>
              <Input id="s-contact" placeholder="Rahul Mehta" {...register('contactName')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-phone">Phone</Label>
              <Input id="s-phone" placeholder="+91-9876543210" {...register('phone')} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-email">Email *</Label>
            <Input id="s-email" type="email" placeholder="sales@company.com" {...register('email')} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-city">City</Label>
              <Input id="s-city" placeholder="Mumbai" {...register('city')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-country">Country</Label>
              <Input id="s-country" placeholder="India" {...register('country')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create Supplier</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
