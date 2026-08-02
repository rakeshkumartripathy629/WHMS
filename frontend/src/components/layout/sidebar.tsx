'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Barcode,
  Bell,
  Boxes,
  ClipboardList,
  Database,
  FileBarChart2,
  FolderTree,
  LayoutDashboard,
  Package,
  PackageX,
  RotateCcw,
  ScrollText,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  Truck,
  UserCog,
  Users,
  Warehouse,
  X,
  type LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Inventory', href: '/inventory', icon: Boxes },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Categories', href: '/categories', icon: FolderTree },
  { label: 'Brands', href: '/brands', icon: Tags },
  { label: 'Orders', href: '/orders', icon: ClipboardList },
  { label: 'Purchase Orders', href: '/purchase-orders', icon: ShoppingCart },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Returns', href: '/returns', icon: RotateCcw },
  { label: 'Reservations', href: '/reservations', icon: PackageX },
  { label: 'Transfers', href: '/transfers', icon: ArrowLeftRight },
  { label: 'Adjustments', href: '/adjustments', icon: SlidersHorizontal },
  { label: 'Damages', href: '/damages', icon: AlertTriangle },
  { label: 'Warehouses', href: '/warehouses', icon: Warehouse },
  { label: 'Suppliers', href: '/suppliers', icon: Truck },
  { label: 'Barcodes', href: '/barcode', icon: Barcode },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Analytics', href: '/analytics', icon: FileBarChart2 },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Audit Logs', href: '/audit-logs', icon: ScrollText },
  { label: 'Users', href: '/users', icon: UserCog },
  { label: 'System', href: '/system', icon: Database },
  { label: 'Settings', href: '/settings', icon: Settings }
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Boxes className="h-4 w-4" />
            </span>
            <span className="text-lg">SmartWMS</span>
          </Link>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-4 text-xs text-muted-foreground">
          <p>Smart Warehouse Management</p>
          <p>v1.0.0</p>
        </div>
      </aside>
    </>
  );
}
