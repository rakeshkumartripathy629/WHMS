'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Database, Plus, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { get, post, patch, ApiError } from '@/lib/api';
import type { SettingsEntry } from '@/types';

const settingSchema = z.object({
  key: z.string().min(1, 'Key is required').regex(/^[a-zA-Z0-9._-]+$/, 'Invalid key format'),
  group: z.string().min(1, 'Group is required'),
  value: z.string().min(1, 'Value is required'),
  valueType: z.enum(['STRING', 'NUMBER', 'BOOLEAN', 'JSON']).default('STRING'),
  isPublic: z.boolean().optional()
});

type SettingForm = z.infer<typeof settingSchema>;

export default function SystemPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SettingsEntry | null>(null);

  const settings = useQuery({
    queryKey: ['settings'],
    queryFn: () => get<SettingsEntry[]>('/settings')
  });

  const groups = useMemo(() => {
    const set = new Set((settings.data ?? []).map((s) => s.group));
    return Array.from(set).sort();
  }, [settings.data]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<SettingForm>({ resolver: zodResolver(settingSchema) });

  const openCreate = () => {
    setEditing(null);
    setError(null);
    reset({ key: '', group: 'GENERAL', value: '', valueType: 'STRING', isPublic: false });
    setDialogOpen(true);
  };

  const openEdit = (entry: SettingsEntry) => {
    setEditing(entry);
    setError(null);
    reset({
      key: entry.key,
      group: entry.group,
      value: typeof entry.value === 'string' ? entry.value : JSON.stringify(entry.value),
      valueType: entry.valueType,
      isPublic: entry.isPublic
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: SettingForm) => {
      const payload = {
        ...values,
        isPublic: values.isPublic
      };
      return editing
        ? patch(`/settings/${editing.key}`, { value: payload.value })
        : post('/settings', payload);
    },
    onSuccess: () => {
      toast(editing ? 'Setting updated' : 'Setting created', 'success');
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to save setting')
  });

  return (
    <div>
      <PageHeader
        title="System"
        description="Runtime configuration and feature toggles"
        actions={
          <Button onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" /> New Setting
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Application Settings</CardTitle>
          <CardDescription>Key-value configuration consumed by the backend</CardDescription>
        </CardHeader>
        <CardContent>
          {settings.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (settings.data ?? []).length === 0 ? (
            <EmptyState
              title="No settings yet"
              description="Add your first configuration key to customise the system."
              action={<Button size="sm" onClick={openCreate}><Plus className="mr-1.5 h-4 w-4" /> New Setting</Button>}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Public</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(settings.data ?? []).map((s) => (
                  <TableRow key={s.key}>
                    <TableCell className="font-medium">{s.key}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{s.group}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate font-mono text-xs text-muted-foreground">
                      {typeof s.value === 'object' ? JSON.stringify(s.value) : String(s.value)}
                    </TableCell>
                    <TableCell>{s.valueType}</TableCell>
                    <TableCell>
                      {s.isPublic ? <Badge variant="success">Yes</Badge> : <Badge variant="outline">No</Badge>}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>Edit</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setError(null); }}
        title={editing ? 'Edit Setting' : 'New Setting'}
        description="Configuration is exposed to the backend at runtime."
      >
        {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
        <form className="space-y-4" onSubmit={handleSubmit((v) => saveMutation.mutate(v))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-key">Key *</Label>
              <Input
                id="s-key"
                placeholder="app.name"
                {...register('key')}
                disabled={!!editing}
              />
              {errors.key && <p className="text-xs text-destructive">{errors.key.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-group">Group *</Label>
              <Select id="s-group" {...register('group')}>
                {groups.length === 0 ? <option value="GENERAL">GENERAL</option> : groups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-valueType">Type</Label>
              <Select
                id="s-valueType"
                {...register('valueType')}
                disabled={!!editing}
                onChange={(e) => {
                  setValue('valueType', e.target.value as SettingForm['valueType']);
                  if (e.target.value === 'BOOLEAN') setValue('value', 'true');
                }}
              >
                {['STRING', 'NUMBER', 'BOOLEAN', 'JSON'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div className="flex items-end space-y-0 pb-1">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-primary" {...register('isPublic')} />
                Publicly readable
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="s-value">Value *</Label>
            <Input id="s-value" placeholder="smart-wms" {...register('value')} />
            {errors.value && <p className="text-xs text-destructive">{errors.value.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || saveMutation.isPending}>
              <Save className="mr-1.5 h-4 w-4" /> Save
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
