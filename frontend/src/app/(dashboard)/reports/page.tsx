'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, RefreshCcw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { api, ApiError, getList } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

type ReportRow = Record<string, unknown>;

const TABS = [
  { id: 'inventory', label: 'Inventory' },
  { id: 'sales', label: 'Sales' },
  { id: 'purchases', label: 'Purchases' },
  { id: 'movements', label: 'Stock Movements' },
  { id: 'low-stock', label: 'Low Stock' },
  { id: 'warehouses', label: 'Warehouses' }
] as const;

type TabId = (typeof TABS)[number]['id'];

const FORMATS = ['json', 'csv', 'excel', 'pdf'];

function RowTable({ rows, columns }: { rows: ReportRow[]; columns: string[] }) {
  if (rows.length === 0) {
    return <EmptyState title="No data" description="No rows matched the current filters." />;
  }
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col}>{col}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, idx) => (
            <TableRow key={idx}>
              {columns.map((col) => {
                const value = row[col];
                const display =
                  typeof value === 'number' ? formatCurrency(value) :
                  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? formatDate(value) :
                  value == null ? '-' : String(value);
                return <TableCell key={col}>{display}</TableCell>;
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function ReportsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<TabId>('inventory');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [format, setFormat] = useState('json');
  const [key, setKey] = useState(0);

  const warehouses = useQuery({
    queryKey: ['report-warehouses'],
    queryFn: () => getList<{ _id: string; name: string }>('/warehouses', { page: 1, limit: 1000 })
  });
  const products = useQuery({
    queryKey: ['report-products'],
    queryFn: () => getList<{ _id: string; name: string; sku: string }>('/products', { page: 1, limit: 1000 })
  });
  const suppliers = useQuery({
    queryKey: ['report-suppliers'],
    queryFn: () => getList<{ _id: string; name: string }>('/suppliers', { page: 1, limit: 1000 })
  });

  const report = useQuery({
    queryKey: ['report', tab, filters, key],
    queryFn: async (): Promise<ReportRow[]> => {
      const params: Record<string, unknown> = {};
      const filterable: Partial<Record<TabId, string[]>> = {
        inventory: ['warehouseId', 'status'],
        sales: ['from', 'to', 'warehouseId', 'status'],
        purchases: ['from', 'to', 'supplierId', 'warehouseId', 'status'],
        movements: ['warehouseId', 'productId', 'type', 'from', 'to']
      };
      for (const f of filterable[tab] ?? []) {
        if (filters[f]) params[f] = filters[f];
      }
      const res = await api.get(`/reports/${tab}`, { params });
      return res.data as ReportRow[];
    },
    enabled: format === 'json'
  });

  async function downloadReport() {
    try {
      const params: Record<string, unknown> = { format };
      const filterable: Partial<Record<TabId, string[]>> = {
        inventory: ['warehouseId', 'status'],
        sales: ['from', 'to', 'warehouseId', 'status'],
        purchases: ['from', 'to', 'supplierId', 'warehouseId', 'status'],
        movements: ['warehouseId', 'productId', 'type', 'from', 'to']
      };
      for (const f of filterable[tab] ?? []) {
        if (filters[f]) params[f] = filters[f];
      }
      const res = await api.get(`/reports/${tab}`, { params, responseType: 'blob' });
      const disposition = res.headers['content-disposition'] as string | undefined;
      const filename = disposition?.match(/filename="?([^"]+)"?/)?.[1] ?? `${tab}-report`;
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('Report downloaded', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to download report', 'error');
    }
  }

  const columns: Record<TabId, string[]> = {
    inventory: ['sku', 'productName', 'warehouseName', 'quantity', 'reservedQuantity', 'available', 'valuation'],
    sales: ['orderNumber', 'status', 'items', 'units', 'revenue', 'placedAt'],
    purchases: ['orderNumber', 'status', 'lines', 'units', 'spend', 'placedAt'],
    movements: ['productSku', 'type', 'quantity', 'referenceType', 'createdAt'],
    'low-stock': ['sku', 'productName', 'warehouseName', 'quantity', 'available', 'reorderPoint'],
    warehouses: ['code', 'name', 'status', 'skus', 'totalUnits', 'reservedUnits']
  };

  const rows = report.data ?? [];

  const setFilter = (name: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (value) next[name] = value;
      else delete next[name];
      return next;
    });
  };

  const warehouseSelect = (name = 'warehouseId') => (
    <Select value={filters[name] ?? ''} onChange={(e) => setFilter(name, e.target.value)}>
      <option value="">All warehouses</option>
      {(warehouses.data?.items ?? []).map((w) => (
        <option key={w._id} value={w._id}>{w.name}</option>
      ))}
    </Select>
  );

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Operational reports with JSON, CSV, Excel and PDF export"
        actions={
          <div className="flex items-center gap-2">
            <Select className="w-28" value={format} onChange={(e) => setFormat(e.target.value)}>
              {FORMATS.map((f) => (
                <option key={f} value={f}>{f.toUpperCase()}</option>
              ))}
            </Select>
            <Button variant="outline" onClick={downloadReport}>
              <Download className="mr-1.5 h-4 w-4" /> Export
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 grid gap-3 rounded-md border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-4">
            {tab === 'inventory' && (
              <>
                <div className="space-y-1.5">{warehouseSelect()}</div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={filters.status ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
                    <option value="">All statuses</option>
                    <option value="IN_STOCK">In stock</option>
                    <option value="LOW_STOCK">Low stock</option>
                    <option value="OUT_OF_STOCK">Out of stock</option>
                    <option value="DAMAGED">Damaged</option>
                    <option value="EXPIRED">Expired</option>
                  </Select>
                </div>
              </>
            )}
            {tab === 'sales' && (
              <>
                <div className="space-y-1.5">
                  <Label>From</Label>
                  <Input type="date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>To</Label>
                  <Input type="date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} />
                </div>
                <div className="space-y-1.5">{warehouseSelect()}</div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Input placeholder="e.g. DELIVERED" value={filters.status ?? ''} onChange={(e) => setFilter('status', e.target.value)} />
                </div>
              </>
            )}
            {tab === 'purchases' && (
              <>
                <div className="space-y-1.5">
                  <Label>From</Label>
                  <Input type="date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>To</Label>
                  <Input type="date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Supplier</Label>
                  <Select value={filters.supplierId ?? ''} onChange={(e) => setFilter('supplierId', e.target.value)}>
                    <option value="">All suppliers</option>
                    {(suppliers.data?.items ?? []).map((s) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">{warehouseSelect()}</div>
              </>
            )}
            {tab === 'movements' && (
              <>
                <div className="space-y-1.5">{warehouseSelect()}</div>
                <div className="space-y-1.5">
                  <Label>Product</Label>
                  <Select value={filters.productId ?? ''} onChange={(e) => setFilter('productId', e.target.value)}>
                    <option value="">All products</option>
                    {(products.data?.items ?? []).map((p) => (
                      <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={filters.type ?? ''} onChange={(e) => setFilter('type', e.target.value)}>
                    <option value="">All types</option>
                    {['PURCHASE_RECEIVED', 'SALES_ISSUED', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT_INCREASE', 'ADJUSTMENT_DECREASE', 'DAMAGE', 'EXPIRY', 'RETURN_IN', 'RESERVED', 'RESERVATION_RELEASED'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>From / To</Label>
                  <div className="flex gap-2">
                    <Input type="date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} />
                    <Input type="date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} />
                  </div>
                </div>
              </>
            )}
            {tab === 'low-stock' && <p className="text-sm text-muted-foreground">Low stock report has no filters.</p>}
            {tab === 'warehouses' && <p className="text-sm text-muted-foreground">Warehouse performance report has no filters.</p>}
            <div className="flex items-end justify-end">
              <Button variant="outline" size="sm" onClick={() => setKey((k) => k + 1)}>
                <RefreshCcw className="mr-1.5 h-4 w-4" /> Refresh
              </Button>
            </div>
          </div>

          {format !== 'json' ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <BarChart3 className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Select an export format above or click Export to download as {format.toUpperCase()}.
              </p>
            </div>
          ) : report.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <RowTable rows={rows} columns={columns[tab]} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
