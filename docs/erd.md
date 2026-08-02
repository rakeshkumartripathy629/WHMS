# Database ERD

MongoDB collections managed by the API. Documents are referenced (not embedded) unless noted.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "owns"
    USERS ||--o{ AUDIT_LOGS : "audited"
    USERS ||--o{ SETTINGS : "manages"
    USERS ||--o{ WAREHOUSES : "manages"

    WAREHOUSES ||--o{ PRODUCTS : "default stock"
    WAREHOUSES ||--o{ INVENTORY : "holds"
    WAREHOUSES ||--o{ SALES_ORDERS : "fulfils"
    WAREHOUSES ||--o{ PURCHASE_ORDERS : "receives"
    WAREHOUSES ||--o{ TRANSFERS : "source/target"
    WAREHOUSES ||--o{ SUPPLIERS : "serves"
    WAREHOUSES ||--o{ CUSTOMERS : "serves"

    CATEGORIES ||--o{ PRODUCTS : "classifies"
    BRANDS ||--o{ PRODUCTS : "manufactured by"
    SUPPLIERS ||--o{ PRODUCTS : "supplies"
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "received from"

    PRODUCTS ||--o{ INVENTORY : "stocked as"
    PRODUCTS ||--o{ SALES_ORDER_ITEMS : "line"
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : "line"

    INVENTORY ||--o{ STOCK_MOVEMENTS : "records"
    INVENTORY ||--o{ RESERVATIONS : "reserved by"
    INVENTORY ||--o{ DAMAGES : "reports"
    INVENTORY ||--o{ ADJUSTMENTS : "corrects"

    CUSTOMERS ||--o{ SALES_ORDERS : "places"
    SALES_ORDERS ||--|{ SALES_ORDER_ITEMS : "contains"
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : "contains"
    SALES_ORDERS ||--o{ RETURNS : "returned against"
    TRANSFERS ||--o{ TRANSFER_ITEMS : "moves"
    NOTIFICATIONS }o--|| USERS : "targets"
```

## Core collections

| Collection       | Purpose                                                      | Key fields |
| ---------------- | ------------------------------------------------------------ | ---------- |
| users            | Accounts, auth state                                         | email, passwordHash, role, isEmailVerified, failedAttempts, lockedUntil |
| sessions         | Refresh sessions for rotation/revocation                     | userId, tokenHash, revokedAt, expiresAt, userAgent |
| warehouses       | Physical locations                                           | code, name, type, status, capacity, isDefault |
| categories       | Product taxonomy (nested via parentId + path)                | name, parentId, path |
| brands           | Product brands                                               | name, isActive |
| suppliers        | Vendors                                                      | companyName, contactName, email, phone, isActive |
| customers        | Buyers                                                       | name, email, company, isActive |
| products         | Sellable/stockable SKUs                                      | name, sku, barcode, categoryId, brandId, unitType, cost, price |
| inventory        | Stock per product per warehouse                              | productId, warehouseId, quantity, reservedQuantity, damagedQuantity, minStock, location, batchNumber, lotNumber, expiryDate, unitCost |
| stockmovements   | Ledger of quantity changes                                   | inventoryId, type, quantity, balanceAfter, reference |
| salesorders      | Orders placed by customers                                   | orderNumber, customerId, status, items[], totalAmount, paymentStatus |
| purchaseorders   | Orders placed with suppliers                                 | poNumber, supplierId, status, items[], totalAmount |
| returns          | Customer returns                                             | salesOrderId, status, reason, items[] |
| reservations     | Reserved stock                                               | inventoryId, quantity, expiresAt, status, reservedAt, fulfilledAt, releasedAt, expiredAt |
| damages          | Damaged stock reports                                        | inventoryId, quantity, reason |
| transfers        | Inter-warehouse transfers                                    | fromWarehouseId, toWarehouseId, status, items[] |
| adjustments      | Inventory corrections                                         | inventoryId, type, quantity, reason, status |
| notifications    | Per-user notifications                                       | userId, title, body, type, isRead |
| auditlogs        | Immutable audit trail                                         | userId, action, entity, entityId, before, after, metadata |
| settings         | Key-value config                                              | key, group, value, valueType, isPublic |
| uploads          | File registry (soft delete)                                  | filename, originalName, mimeType, size, storagePath |

## Indexes & integrity

- `salesorders.orderNumber` + `deletedAt` — unique.
- `products.sku` + `deletedAt` — unique; `barcode` indexed.
- `inventory.productId` + `warehouseId` + `deletedAt` — unique (one stock record per pair);
  `batchNumber`, `lotNumber`, `expiryDate` indexed for batch listing and expiry checks.
- `stockmovements.inventoryId`, `productId`, `warehouseId`, `createdAt` — indexed for analytics.
- `auditlogs.userId`/`entity`/`createdAt` — indexed for fast history queries.
- Soft deletes (`deletedAt`) are used throughout; list queries filter `deletedAt: null`.

## Valuation & batch status

- **Valuation** (`GET /inventory/valuation?method=FIFO|LIFO|AVERAGE`) computes inventory value and
  COGS from the stock-movement ledger using FIFO (oldest layers first), LIFO (newest layers first),
  or a running weighted-average cost.
- **Batch status** (`GET /inventory/batches?status=valid|expiring|expired`) flags inventory with an
  `expiryDate`: `expired` when past due, `expiring` within 30 days, otherwise `valid`. The
  batch-expiry scheduler (`SCHEDULER_BATCH_EXPIRY_INTERVAL_SEC`) re-checks periodically.
- **Reservation expiry** — `expiresAt` defaults to now + `RESERVATION_EXPIRES_IN_MIN`; the
  `reservation-expiry` scheduler releases stock for overdue reservations automatically.
