'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  IndianRupee,
  Package,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { get } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { DashboardOverview, SalesOrder } from '@/types';

interface AnalyticsOverview {
  revenue: number;
  unitsSold: number;
  averageOrderValue: number;
  totalOrders: number;
  inventoryValue: number;
  skusInStock: number;
  totalUnits: number;
  reservedUnits: number;
  lowStockItems: number;
  stockMovements: number;
  period: { from: string | null; to: string | null };
}

interface SalesTrendPoint {
  period: string;
  revenue: number;
  orders: number;
  units: number;
}

const PIE_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

export default function DashboardPage() {
  const analytics = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => get<AnalyticsOverview>('/analytics/overview')
  });

  const salesTrend = useQuery({
    queryKey: ['analytics', 'sales-trend'],
    queryFn: () => get<SalesTrendPoint[]>('/analytics/sales-trend')
  });

  const orderBreakdown = useQuery({
    queryKey: ['analytics', 'order-status'],
    queryFn: () => get<Array<{ status: string; count: number }>>('/analytics/order-status')
  });

  const dashboard = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => get<DashboardOverview>('/dashboard')
  });

  const recentOrders: SalesOrder[] = useMemo(() => dashboard.data?.recentOrders ?? [], [dashboard.data]);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live warehouse performance at a glance"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Revenue (period)"
          value={formatCurrency(analytics.data?.revenue)}
          icon={IndianRupee}
          accent="success"
          loading={analytics.isLoading}
          hint={`${analytics.data?.unitsSold ?? 0} units sold`}
        />
        <StatCard
          title="Orders"
          value={analytics.data?.totalOrders ?? 0}
          icon={ClipboardList}
          loading={analytics.isLoading}
          hint={`Avg. ${formatCurrency(analytics.data?.averageOrderValue)} / order`}
        />
        <StatCard
          title="Inventory Value"
          value={formatCurrency(analytics.data?.inventoryValue)}
          icon={Package}
          accent="warning"
          loading={analytics.isLoading}
          hint={`${analytics.data?.skusInStock ?? 0} SKUs · ${analytics.data?.totalUnits ?? 0} units`}
        />
        <StatCard
          title="Low Stock Items"
          value={analytics.data?.lowStockItems ?? 0}
          icon={AlertTriangle}
          accent="danger"
          loading={analytics.isLoading}
          hint={`${analytics.data?.stockMovements ?? 0} stock movements recorded`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Sales Trend</CardTitle>
            <CardDescription>Revenue over the recent period</CardDescription>
          </CardHeader>
          <CardContent>
            {salesTrend.isLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={288}>
                <AreaChart data={salesTrend.data ?? []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="period"
                    tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" tickFormatter={(v) => formatCurrency(v)} width={80} />
                  <Tooltip formatter={(value) => [formatCurrency(Number(value)), 'Revenue']} />
                  <Area type="monotone" dataKey="revenue" stroke="#2563eb" fill="url(#revenue)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Status</CardTitle>
            <CardDescription>Breakdown by current state</CardDescription>
          </CardHeader>
          <CardContent>
            {orderBreakdown.isLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={288}>
                <PieChart>
                  <Pie
                    data={orderBreakdown.data ?? []}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {(orderBreakdown.data ?? []).map((entry, index) => (
                      <Cell key={entry.status} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest sales orders across warehouses</CardDescription>
          </div>
          <Link href="/orders" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {dashboard.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : recentOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Placed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell className="font-medium">{order.orderNumber}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(order.totalAmount)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
