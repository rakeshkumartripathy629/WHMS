'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { get } from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { useSocketEvent } from '@/hooks/use-realtime';
import { useQueryClient } from '@tanstack/react-query';

interface TopProduct {
  productId: string;
  sku: string;
  name: string;
  unitsSold: number;
  revenue: number;
}

interface WarehousePerformance {
  warehouseId: string;
  name: string;
  skus: number;
  totalUnits: number;
  reservedUnits: number;
  damagedUnits: number;
  fillRate: number;
}

interface Valuation {
  warehouseId: string;
  warehouseName: string;
  units: number;
  valuation: number;
}

interface DeadStockRow {
  sku: string;
  name: string;
  warehouse: string;
  quantity: number;
  estimatedValue: number;
}

export default function AnalyticsPage() {
  const queryClient = useQueryClient();
  const [deadStockDays, setDeadStockDays] = useState(30);

  useSocketEvent('inventory:updated', () => {
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  });

  const topProducts = useQuery({
    queryKey: ['analytics', 'top-products'],
    queryFn: () => get<TopProduct[]>('/analytics/top-products', { limit: 8 })
  });

  const warehousePerformance = useQuery({
    queryKey: ['analytics', 'warehouse-performance'],
    queryFn: () => get<WarehousePerformance[]>('/analytics/warehouse-performance')
  });

  const valuation = useQuery({
    queryKey: ['analytics', 'inventory-valuation'],
    queryFn: () => get<Valuation[]>('/analytics/inventory-valuation')
  });

  const deadStock = useQuery({
    queryKey: ['analytics', 'dead-stock', { days: deadStockDays }],
    queryFn: () => get<DeadStockRow[]>('/analytics/dead-stock', { days: deadStockDays })
  });

  return (
    <div>
      <PageHeader title="Analytics" description="Deep-dive insights into sales, stock and warehouses" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
            <CardDescription>By units sold in the recent period</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.isLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : (topProducts.data ?? []).length === 0 ? (
              <EmptyState title="No sales data" description="Sell some products to see rankings here." />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProducts.data ?? []} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                  <XAxis type="number" className="text-xs" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={150}
                    tickFormatter={(value) => (String(value).length > 22 ? `${String(value).slice(0, 22)}…` : value)}
                    className="text-xs"
                  />
                  <Tooltip
                    formatter={(value, name) =>
                      name === 'revenue' ? formatCurrency(Number(value)) : formatNumber(Number(value))
                    }
                  />
                  <Legend />
                  <Bar dataKey="unitsSold" name="Units sold" fill="#2563eb" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inventory Valuation by Warehouse</CardTitle>
            <CardDescription>Value of on-hand stock at cost</CardDescription>
          </CardHeader>
          <CardContent>
            {valuation.isLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : (valuation.data ?? []).length === 0 ? (
              <EmptyState title="No inventory" description="Stock records will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={valuation.data ?? []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="warehouseName" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value) => [formatCurrency(Number(value)), 'Valuation']} />
                  <Bar dataKey="valuation" name="Valuation" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Warehouse Performance</CardTitle>
            <CardDescription>Stock position and fill rate by location</CardDescription>
          </CardHeader>
          <CardContent>
            {warehousePerformance.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (warehousePerformance.data ?? []).length === 0 ? (
              <EmptyState title="No warehouses" description="Add warehouses to see performance." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right">SKUs</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                    <TableHead className="text-right">Fill rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(warehousePerformance.data ?? []).map((w) => (
                    <TableRow key={w.warehouseId}>
                      <TableCell className="font-medium">{w.name}</TableCell>
                      <TableCell className="text-right">{formatNumber(w.skus)}</TableCell>
                      <TableCell className="text-right">{formatNumber(w.totalUnits)}</TableCell>
                      <TableCell className="text-right text-amber-600">{formatNumber(w.reservedUnits)}</TableCell>
                      <TableCell className="text-right font-medium">{w.fillRate}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Dead Stock</CardTitle>
              <CardDescription>Items with no movement in the selected window</CardDescription>
            </div>
            <Select
              value={String(deadStockDays)}
              onChange={(e) => setDeadStockDays(Number(e.target.value))}
              className="w-36"
            >
              <option value="30">30 days</option>
              <option value="60">60 days</option>
              <option value="90">90 days</option>
            </Select>
          </CardHeader>
          <CardContent>
            {deadStock.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (deadStock.data ?? []).length === 0 ? (
              <EmptyState title="No dead stock" description="All items moved within the selected window." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(deadStock.data ?? []).map((row, idx) => (
                    <TableRow key={`${row.sku}-${idx}`}>
                      <TableCell>
                        <span className="block font-medium">{row.name}</span>
                        <span className="font-mono text-xs text-muted-foreground">{row.sku}</span>
                      </TableCell>
                      <TableCell>{row.warehouse}</TableCell>
                      <TableCell className="text-right">{formatNumber(row.quantity)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(row.estimatedValue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
