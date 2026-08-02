'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ScrollText } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getList } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { AuditLog } from '@/types';

const ACTION_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive' | 'default'> = {
  CREATE: 'success',
  UPDATE: 'default',
  DELETE: 'destructive',
  LOGIN: 'secondary',
  LOGOUT: 'secondary',
  APPROVE: 'success',
  REJECT: 'destructive',
  VIEW: 'secondary',
  EXPORT: 'warning',
  DOWNLOAD: 'warning'
};

const ENTITIES = [
  'USER', 'WAREHOUSE', 'PRODUCT', 'CATEGORY', 'BRAND', 'SUPPLIER', 'CUSTOMER',
  'INVENTORY', 'PURCHASE_ORDER', 'SALES_ORDER', 'RESERVATION', 'TRANSFER',
  'ADJUSTMENT', 'DAMAGE', 'RETURN', 'SETTING'
];

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');

  const logs = useQuery({
    queryKey: ['audit-logs', { page, search: debouncedSearch, action, entity }],
    queryFn: () =>
      getList<AuditLog>('/audit-logs', {
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        action: action || undefined,
        entity: entity || undefined
      })
  });

  const items = logs.data?.items ?? [];
  const meta = logs.data?.meta;

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Immutable trail of system activity (admin / auditor only)"
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search actor, entity…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDebouncedSearch(search)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select className="w-40" value={action} onChange={(e) => setAction(e.target.value)}>
                <option value="">All actions</option>
                {Object.keys(ACTION_VARIANTS).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </Select>
              <Select className="w-44" value={entity} onChange={(e) => setEntity(e.target.value)}>
                <option value="">All entities</option>
                {ENTITIES.map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </Select>
              <Button variant="outline" size="sm" onClick={() => setDebouncedSearch(search)}>Search</Button>
            </div>
          </div>

          {logs.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No audit logs found" description="Try adjusting your filters." />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((log) => (
                    <TableRow key={log._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <ScrollText className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <Badge variant={ACTION_VARIANTS[log.action] ?? 'secondary'}>{log.action}</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{log.entity}</p>
                        <p className="font-mono text-xs text-muted-foreground">{log.entityId ?? ''}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{log.actorEmail ?? 'System'}</p>
                        <p className="text-xs text-muted-foreground">{log.actorRole ?? ''}</p>
                      </TableCell>
                      <TableCell className="max-w-[24rem]">
                        {log.metadata ? (
                          <pre className="truncate font-mono text-xs text-muted-foreground">
                            {JSON.stringify(log.metadata)}
                          </pre>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(log.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
