import { EventEmitter } from 'node:events';

export const EventBus = new EventEmitter();
EventBus.setMaxListeners(100);

export enum DomainEvents {
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
  USER_DELETED = 'user.deleted',
  USER_LOCKED = 'user.locked',
  USER_LOGGED_IN = 'user.logged_in',
  LOGIN_FAILED = 'user.login_failed',
  AUTH_TOKEN_REFRESHED = 'auth.token_refreshed',
  AUTH_LOGOUT = 'auth.logout',
  PASSWORD_CHANGED = 'auth.password_changed',
  PASSWORD_RESET_REQUESTED = 'auth.password_reset_requested',
  EMAIL_VERIFICATION_REQUESTED = 'auth.email_verification_requested',
  EMAIL_VERIFIED = 'auth.email_verified',
  OTP_GENERATED = 'auth.otp_generated',

  WAREHOUSE_CREATED = 'warehouse.created',
  WAREHOUSE_UPDATED = 'warehouse.updated',
  PRODUCT_CREATED = 'product.created',
  PRODUCT_UPDATED = 'product.updated',
  CATEGORY_CREATED = 'category.created',
  CATEGORY_UPDATED = 'category.updated',
  BRAND_CREATED = 'brand.created',
  BRAND_UPDATED = 'brand.updated',
  SUPPLIER_CREATED = 'supplier.created',
  CUSTOMER_CREATED = 'customer.created',

  STOCK_IN = 'inventory.stock_in',
  STOCK_OUT = 'inventory.stock_out',
  STOCK_ADJUSTED = 'inventory.adjusted',
  STOCK_TRANSFERRED = 'inventory.transferred',
  STOCK_RESERVED = 'inventory.reserved',
  RESERVATION_RELEASED = 'inventory.reservation_released',
  RESERVATION_EXPIRED = 'inventory.reservation_expired',
  STOCK_DAMAGED = 'inventory.damaged',
  STOCK_EXPIRED = 'inventory.expired',
  LOW_STOCK = 'inventory.low_stock',
  OUT_OF_STOCK = 'inventory.out_of_stock',

  PURCHASE_ORDER_CREATED = 'purchase_order.created',
  PURCHASE_ORDER_STATUS_CHANGED = 'purchase_order.status_changed',
  SALES_ORDER_CREATED = 'sales_order.created',
  SALES_ORDER_STATUS_CHANGED = 'sales_order.status_changed',
  SALE_COMPLETED = 'sales_order.completed',
  SALE_CANCELLED = 'sales_order.cancelled',
  RETURN_CREATED = 'returns.created',

  NOTIFICATION_CREATED = 'notification.created',
  AUDIT_LOG_CREATED = 'audit.created'
}

export default EventBus;
