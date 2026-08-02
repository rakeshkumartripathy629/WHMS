export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorBody {
  success: boolean;
  statusCode: number;
  message: string;
  errors?: Array<{ field: string; message: string }>;
  timestamp: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  warehouseId?: string | null;
}

export interface LoginResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface Warehouse {
  _id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  location?: { address?: string; city?: string; state?: string; country?: string };
  totalBins?: number;
  isDefault?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  _id: string;
  name: string;
  sku: string;
  barcode: string;
  description?: string;
  categoryId?: { _id: string; name: string } | string;
  brandId?: { _id: string; name: string } | string;
  unitType: string;
  cost: number;
  price: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  _id: string;
  productId?: Product;
  warehouseId?: Warehouse;
  quantity: number;
  reservedQuantity: number;
  availableQuantity?: number;
  location?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SalesOrder {
  _id: string;
  orderNumber: string;
  customerId?: { _id: string; name: string } | string;
  warehouseId?: { _id: string; name: string } | string;
  status: string;
  totalAmount: number;
  paymentStatus: string;
  items?: Array<{ productId: string; quantity: number; price: number; amount: number }>;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardOverview {
  inventoryCount: number;
  lowStockCount: number;
  pendingTransfers: number;
  pendingAdjustments: number;
  openReservations: number;
  recentOrders: SalesOrder[];
  recentReturns: unknown[];
}

export interface StockMovement {
  _id: string;
  inventoryId?: string;
  productId?: string;
  warehouseId?: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  reference?: string;
  reason?: string;
  notes?: string;
  createdAt: string;
}

export interface SettingsEntry {
  _id: string;
  key: string;
  group: string;
  value: unknown;
  valueType: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
  isPublic: boolean;
}

export interface Customer {
  _id: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  _id: string;
  name: string;
  code: string;
  description?: string;
  parentId?: { _id: string; name: string } | string | null;
  sortOrder?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  _id: string;
  name: string;
  code: string;
  description?: string;
  website?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrder {
  _id: string;
  orderNumber: string;
  supplierId?: { _id: string; name: string } | string;
  warehouseId?: { _id: string; name: string } | string;
  status: string;
  totalAmount?: number;
  expectedArrival?: string | null;
  items?: Array<{ productId: string; quantity: number; unitPrice: number; total?: number }>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnRecord {
  _id: string;
  returnNumber: string;
  salesOrderId?: string;
  customerId?: { _id: string; name: string } | string;
  warehouseId?: { _id: string; name: string } | string;
  status: string;
  items?: Array<{ productId: string; quantity: number; reason?: string }>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Reservation {
  _id: string;
  reservationNumber: string;
  warehouseId?: { _id: string; name: string } | string;
  customerId?: { _id: string; name: string } | string;
  items: Array<{ productId: string; quantity: number; notes?: string }>;
  status: string;
  reservedAt: string;
  expiresAt?: string | null;
  fulfilledAt?: string | null;
  releasedAt?: string | null;
  expiredAt?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transfer {
  _id: string;
  transferNumber: string;
  sourceWarehouseId?: { _id: string; name: string } | string;
  destinationWarehouseId?: { _id: string; name: string } | string;
  status: string;
  items?: Array<{ productId: string; quantity: number }>;
  shippedAt?: string | null;
  receivedAt?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Adjustment {
  _id: string;
  adjustmentNumber: string;
  warehouseId?: { _id: string; name: string } | string;
  productId?: { _id: string; name: string; sku?: string } | string;
  quantity: number;
  type: string;
  status: string;
  reason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DamageRecord {
  _id: string;
  damageNumber: string;
  warehouseId?: { _id: string; name: string } | string;
  items?: Array<{ productId: string; quantity: number; reason?: string }>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  channel: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  warehouseId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  role: string;
  warehouseId?: string | null;
  phone?: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BatchItem {
  inventoryId: string;
  productId: string;
  product?: { _id: string; name: string; sku: string; barcode?: string | null } | null;
  warehouseId: string;
  warehouse?: { _id: string; name: string; code?: string | null } | null;
  batchNumber: string | null;
  lotNumber: string | null;
  expiryDate: string | null;
  quantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  status: 'valid' | 'expiring' | 'expired';
}

export interface ValuationResult {
  method: 'FIFO' | 'LIFO' | 'AVERAGE';
  totalInventoryValue: number;
  totalCogs: number;
  itemCount: number;
  items: Array<{
    productId: string;
    product: { _id: string; name: string; sku: string; barcode?: string | null } | null;
    quantityOnHand: number;
    inventoryValue: number;
    cogs: number;
    averageCost: number;
    batches: Array<{ batchNumber: string | null; quantity: number; unitCost: number }>;
  }>;
}
