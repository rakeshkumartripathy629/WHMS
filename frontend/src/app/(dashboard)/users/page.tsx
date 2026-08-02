'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2 } from 'lucide-react';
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
import { formatDate, initials } from '@/lib/utils';
import type { UserRecord } from '@/types';

const ROLES = ['ADMIN', 'WAREHOUSE_MANAGER', 'INVENTORY_MANAGER', 'OPERATOR', 'AUDITOR'];

const ROLE_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive' | 'default'> = {
  ADMIN: 'destructive',
  WAREHOUSE_MANAGER: 'success',
  INVENTORY_MANAGER: 'warning',
  OPERATOR: 'secondary',
  AUDITOR: 'default'
};

const createUserSchema = z
  .object({
    name: z.string().min(2, 'Min 2 characters').max(100),
    email: z.string().email('Invalid email'),
    password: z.string().min(8, 'Min 8 characters').regex(/[a-zA-Z]/, 'Must contain a letter').regex(/\d/, 'Must contain a number'),
    role: z.enum(['ADMIN', 'WAREHOUSE_MANAGER', 'INVENTORY_MANAGER', 'OPERATOR', 'AUDITOR']),
    warehouseId: z.string().optional().or(z.literal('')),
    phone: z.string().optional().or(z.literal(''))
  })
  .refine((v) => v.role !== 'WAREHOUSE_MANAGER' || !!v.warehouseId, {
    message: 'Warehouse managers must be assigned a warehouse',
    path: ['warehouseId']
  });

type CreateUserForm = z.infer<typeof createUserSchema>;

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['users', { page, search: debouncedSearch }],
    queryFn: () =>
      getList<UserRecord>('/users', {
        page,
        limit: 15,
        search: debouncedSearch || undefined
      })
  });

  const warehouses = useQuery({
    queryKey: ['user-warehouses'],
    queryFn: () => getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 })
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: 'OPERATOR' }
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateUserForm) =>
      post('/users', {
        ...values,
        warehouseId: values.warehouseId || undefined,
        phone: values.phone || undefined
      }),
    onSuccess: () => {
      toast('User created', 'success');
      setDialogOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create user')
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => patch(`/users/${id}`, { isActive: !isActive }),
    onSuccess: () => {
      toast('User status updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to update user', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/users/${id}`),
    onSuccess: () => {
      toast('User deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast(err instanceof ApiError ? err.message : 'Failed to delete user', 'error')
  });

  const items = users.data?.items ?? [];
  const meta = users.data?.meta;
  const warehouseMap = new Map((warehouses.data?.items ?? []).map((w) => [w._id, w.name]));

  return (
    <div>
      <PageHeader
        title="Users"
        description="Manage user accounts, roles and warehouse access"
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New User
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name or email…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
          </div>

          {users.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No users found"
              description="Create a user to grant access."
              action={<Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New User</Button>}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead>Last login</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-28" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                            {initials(user.name)}
                          </span>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ROLE_VARIANTS[user.role] ?? 'secondary'}>{user.role}</Badge>
                      </TableCell>
                      <TableCell>{user.warehouseId ? warehouseMap.get(String(user.warehouseId)) ?? '-' : '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never'}</TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? 'success' : 'destructive'}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-primary"
                            onClick={() => toggleActiveMutation.mutate({ id: user._id, isActive: user.isActive })}
                          >
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMutation.mutate(user._id)}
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
        title="New User"
        description="Create a user account with role-based access."
        className="max-w-xl"
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((values) => createMutation.mutate(values))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="user-name">Name *</Label>
              <Input id="user-name" placeholder="Full name" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-email">Email *</Label>
              <Input id="user-email" type="email" placeholder="user@example.com" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="user-password">Password *</Label>
              <Input id="user-password" type="password" placeholder="Min 8 chars, letter + number" {...register('password')} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-role">Role *</Label>
              <Select id="user-role" defaultValue="" {...register('role')}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
                ))}
              </Select>
              {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="user-warehouse">Warehouse</Label>
            <Select id="user-warehouse" defaultValue="" {...register('warehouseId')}>
              <option value="">None</option>
              {(warehouses.data?.items ?? []).map((w) => (
                <option key={w._id} value={w._id}>{w.name}</option>
              ))}
            </Select>
            {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="user-phone">Phone</Label>
            <Input id="user-phone" placeholder="Optional phone number" {...register('phone')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Create User</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
