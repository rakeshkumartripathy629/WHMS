import { Role } from '@shared/enums';

export const ROLES = Role;

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  [Role.ADMIN]: ['*'],
  [Role.WAREHOUSE_MANAGER]: [
    'dashboard.read',
    'warehouse.read',
    'warehouse.manage',
    'product.read',
    'product.manage',
    'supplier.read',
    'customer.read',
    'inventory.read',
    'inventory.manage',
    'purchase_order.read',
    'purchase_order.manage',
    'sales_order.read',
    'sales_order.manage',
    'transfer.manage',
    'adjustment.manage',
    'return.manage',
    'report.read'
  ],
  [Role.INVENTORY_MANAGER]: [
    'dashboard.read',
    'product.read',
    'inventory.read',
    'inventory.manage',
    'transfer.manage',
    'adjustment.manage',
    'reservation.manage',
    'report.read'
  ],
  [Role.OPERATOR]: [
    'dashboard.read',
    'inventory.read',
    'sales_order.read',
    'purchase_order.read',
    'transfer.read'
  ],
  [Role.AUDITOR]: ['audit.read', 'report.read', 'inventory.read', 'dashboard.read']
};

export const ALL_ROLES = Object.values(Role);

export const ALL_PERMISSIONS = [
  '*',
  'dashboard.read',
  'warehouse.read',
  'warehouse.manage',
  'product.read',
  'product.manage',
  'supplier.read',
  'customer.read',
  'inventory.read',
  'inventory.manage',
  'purchase_order.read',
  'purchase_order.manage',
  'sales_order.read',
  'sales_order.manage',
  'transfer.manage',
  'adjustment.manage',
  'return.manage',
  'report.read',
  'reservation.manage',
  'audit.read'
];
