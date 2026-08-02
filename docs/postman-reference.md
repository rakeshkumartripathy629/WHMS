# SmartWMS — Complete Postman API Reference

All endpoints, request bodies, and example responses for the backend.

- **Base URL:** `http://localhost:5000/api/v1`
- **Swagger UI:** `http://localhost:5000/api-docs` (JSON: `http://localhost:5000/api-docs.json`)
- **Auth:** send `Authorization: Bearer <accessToken>` on every request except the ones marked `[Public]`.
- **Pagination:** every `GET /` list accepts `page` (default 1), `limit` (default 20), `sortBy` (default `createdAt`), `sortOrder` (`asc`|`desc`).
- **IDs:** MongoDB ObjectId strings (24 hex chars). Create parents first (warehouse → category/brand/supplier/customer → product → inventory → orders), then copy the returned `_id`.

---

## Response Envelope

**Success**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request completed successfully",
  "data": { },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

**Error (validation)**
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "details": [
    { "field": "email", "message": "Invalid email address" }
  ],
  "path": "/api/v1/customers",
  "method": "POST",
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

**Error (auth / not found / rate limit)**
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Authentication required",
  "code": "UNAUTHORIZED",
  "path": "/api/v1/products",
  "method": "GET",
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

**Common HTTP status codes**
- `200` OK / `201` Created / `204` No content
- `400` Validation error
- `401` Missing/invalid token, bad credentials
- `403` Role not allowed
- `404` Not found
- `409` Duplicate / conflict
- `429` Rate limit exceeded
- `503` Service degraded (health check)

---

## Roles

| Role | Value |
|---|---|
| Admin | `ADMIN` |
| Warehouse Manager | `WAREHOUSE_MANAGER` |
| Inventory Manager | `INVENTORY_MANAGER` |
| Operator | `OPERATOR` |
| Auditor | `AUDITOR` |

**Pattern used throughout the API:**
- `GET` (list/detail): any authenticated user.
- `POST`/`PATCH`: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER` (warehouses & users are exceptions below).
- `DELETE`: `ADMIN` only.
- Reports/Analytics: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`, `AUDITOR`.
- Audit logs: `ADMIN`, `AUDITOR`.

---

## 1. Health `[Public]`

### GET /health — Service health check
Response 200 or 503:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Service healthy",
  "data": {
    "status": "up",
    "uptime": 3600,
    "timestamp": "2026-08-01T10:00:00.000Z"
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /health/live — Liveness probe `[Public]`
```json
{ "success": true, "statusCode": 200, "message": "OK", "data": { "status": "alive" }, "timestamp": "2026-08-01T10:00:00.000Z" }
```

---

## 2. Auth

### POST /auth/register `[Public]` (rate limited)
**Body**
```json
{
  "name": "Rakesh Verma",
  "email": "rakesh@example.com",
  "password": "Secret123",
  "phone": "+91 98765 43210"
}
```
Password rules: min length from env (default 8), at least one letter + one digit, max 128. `phone` optional or `""`.

**Response 201**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Registration successful. Please verify your email.",
  "data": { "id": "65a1b2c3d4e5f60708090a0b", "email": "rakesh@example.com", "name": "Rakesh Verma" },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### POST /auth/login `[Public]` (rate limited)
**Body**
```json
{ "email": "rakesh@example.com", "password": "Secret123" }
```
**Response 200**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": { "id": "65a1b2c3d4e5f60708090a0b", "email": "rakesh@example.com", "name": "Rakesh Verma", "role": "ADMIN" },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```
**401 (bad credentials):**
```json
{ "success": false, "statusCode": 401, "message": "Invalid credentials", "code": "UNAUTHORIZED", "path": "/api/v1/auth/login", "method": "POST", "timestamp": "2026-08-01T10:00:00.000Z" }
```

### POST /auth/refresh `[Public]` (rate limited)
**Body** (or send refresh token in `refresh_token` cookie)
```json
{ "refreshToken": "eyJhbGciOiJIUzI1NiIs..." }
```
**Response 200** — same shape as login (`user`, `accessToken`, `refreshToken`, `expiresIn`).

### POST /auth/logout (authenticated)
**Body**
```json
{ "refreshToken": "eyJhbGciOiJIUzI1NiIs..." }
```
**Response 200:** `{ "success": true, "statusCode": 200, "message": "Logged out successfully", "data": null, "timestamp": "..." }`

### POST /auth/logout-all (authenticated)
No body. **Response 200:** `{ ... "message": "All sessions terminated", "data": null, ... }`

### POST /auth/verify-email `[Public]` (rate limited)
**Body**
```json
{ "token": "<token-from-verification-link>" }
```
**Response 200:** `"message": "Email verified successfully"`, `data: null`.

### POST /auth/resend-verification `[Public]` (rate limited)
**Body**
```json
{ "email": "rakesh@example.com" }
```
**Response 200:** `"message": "Verification link sent"`, `data: null`.

### POST /auth/forgot-password `[Public]` (rate limited)
**Body**
```json
{ "email": "rakesh@example.com" }
```
**Response 200:** `"message": "Password reset link sent (if the account exists)"`, `data: null`.

### POST /auth/reset-password `[Public]` (rate limited)
**Body**
```json
{
  "token": "<token-from-reset-link>",
  "password": "NewSecret123"
}
```
**Response 200:** `"message": "Password reset successfully"`, `data: null`.

### POST /auth/change-password (authenticated)
**Body**
```json
{
  "oldPassword": "Secret123",
  "newPassword": "NewSecret456"
}
```
**Response 200:** `"message": "Password changed successfully"`, `data: null`. (Other sessions are revoked.)

### POST /auth/otp/send `[Public]` (rate limited)
**Body**
```json
{
  "email": "rakesh@example.com",
  "purpose": "LOGIN"
}
```
`purpose`: `EMAIL_VERIFY` | `PASSWORD_RESET` | `LOGIN` (optional).

### POST /auth/otp/verify `[Public]` (rate limited)
**Body**
```json
{
  "email": "rakesh@example.com",
  "purpose": "LOGIN",
  "otp": "482913"
}
```

### GET /auth/me (authenticated)
**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Current user",
  "data": {
    "id": "65a1b2c3d4e5f60708090a0b",
    "email": "rakesh@example.com",
    "name": "Rakesh Verma",
    "role": "ADMIN",
    "warehouseId": null,
    "phone": "+91 98765 43210",
    "status": "ACTIVE",
    "createdAt": "2026-08-01T10:00:00.000Z"
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /auth/sessions (authenticated)
List of active sessions:
```json
{
  "success": true, "statusCode": 200, "message": "Active sessions",
  "data": [
    {
      "sessionId": "65a1b2c3d4e5f60708090a0c",
      "device": "Mozilla/5.0 ...",
      "ip": "::1",
      "createdAt": "2026-08-01T09:00:00.000Z",
      "lastActiveAt": "2026-08-01T10:00:00.000Z",
      "current": true
    }
  ],
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### DELETE /auth/sessions/:sessionId (authenticated)
**Path:** `sessionId`
**Response 200:** `"message": "Session revoked"`, `data: null`.

---

## 3. Users  (list/detail: any role; create/update: `ADMIN`, `WAREHOUSE_MANAGER`; delete: `ADMIN`)

### GET /users
Query: `role`, `isActive`, `search`, `page`, `limit`.

### POST /users
**Body**
```json
{
  "name": "Anita Sharma",
  "email": "anita@example.com",
  "password": "Secret123",
  "role": "INVENTORY_MANAGER",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "phone": "+91 91234 56789",
  "isActive": true
}
```
Role: `ADMIN` | `WAREHOUSE_MANAGER` | `INVENTORY_MANAGER` | `OPERATOR` | `AUDITOR`.

**Response 201**
```json
{
  "success": true, "statusCode": 201, "message": "User created successfully",
  "data": {
    "_id": "65a1b2c3d4e5f60708090a0c",
    "name": "Anita Sharma",
    "email": "anita@example.com",
    "role": "INVENTORY_MANAGER",
    "warehouseId": "65a1b2c3d4e5f60708090a0b",
    "phone": "+91 91234 56789",
    "isActive": true,
    "status": "ACTIVE",
    "createdAt": "2026-08-01T10:00:00.000Z",
    "updatedAt": "2026-08-01T10:00:00.000Z"
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /users/:userId
### PATCH /users/:userId
Any subset of the create fields (password optional to change, `isActive` toggles activation).

### DELETE /users/:userId (`ADMIN`)
**Response 200:** `"message": "User deleted successfully"`, `data: null`.

---

## 4. Warehouses  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`; delete & set-default: `ADMIN`)

### GET /warehouses
Query: `type`, `status`, `search`, `page`, `limit`.

### POST /warehouses
**Body**
```json
{
  "name": "Mumbai Central Warehouse",
  "type": "DISTRIBUTION",
  "status": "ACTIVE",
  "description": "Primary distribution hub",
  "address": {
    "street": "12 MIDC Industrial Area",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400093",
    "country": "India"
  },
  "phone": "+91 22 4000 1234",
  "email": "mumbai@smartwms.in",
  "managerId": "65a1b2c3d4e5f60708090a0b",
  "capacity": { "total": 5000, "used": 1200, "unit": "pallet" },
  "totalBins": 300,
  "isDefault": true
}
```
`type`: `DISTRIBUTION` | `STORAGE` | `FULFILLMENT` | `CROSS_DOCK` | `COLD_STORAGE`.
`status`: `ACTIVE` | `INACTIVE` | `MAINTENANCE`.

**Response 201:** returns the created warehouse object (with `_id`, `createdAt`, `updatedAt`).

### GET /warehouses/:warehouseId
### PATCH /warehouses/:warehouseId
Any subset of create fields.
### DELETE /warehouses/:warehouseId (`ADMIN`)
### PATCH /warehouses/:warehouseId/default (`ADMIN`)
**Response 200:** `"message": "Warehouse set as default successfully"`.

---

## 5. Categories  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /categories
Query: `parentId`, `isActive`, `search`, `page`, `limit`.

### GET /categories/tree
Returns nested category tree (no pagination):
```json
{
  "success": true, "statusCode": 200, "message": "Category tree retrieved",
  "data": [
    {
      "_id": "65a1b2c3d4e5f60708090a0d",
      "name": "Beverages",
      "code": "BEV",
      "children": [
        { "_id": "...", "name": "Soft Drinks", "code": "BEV_SD", "children": [] }
      ]
    }
  ],
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### POST /categories
**Body**
```json
{
  "name": "Beverages",
  "code": "BEV",
  "description": "All beverage products",
  "parentId": null,
  "isActive": true,
  "sortOrder": 1,
  "imageUrl": "https://example.com/bev.png"
}
```
`code` is uppercased automatically (2–20 chars). `parentId` optional (24-char id or null).

**Response 201:** created category object. **409** if name/code already exists, **409** on delete if it has subcategories.

### GET /categories/:categoryId
### PATCH /categories/:categoryId
### DELETE /categories/:categoryId

---

## 6. Brands  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /brands
Query: `isActive`, `search`, `page`, `limit`.

### POST /brands
**Body**
```json
{
  "name": "Coca-Cola",
  "code": "CC",
  "description": "Beverage brand",
  "logoUrl": "https://example.com/cc-logo.png",
  "website": "https://coca-cola.com",
  "isActive": true
}
```
`code` uppercased (2–20 chars). `logoUrl`/`website` optional or null.

### GET /brands/:brandId
### PATCH /brands/:brandId
### DELETE /brands/:brandId

---

## 7. Customers  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /customers
Query: `warehouseId`, `isActive`, `search`, `page`, `limit`.

### POST /customers
**Body**
```json
{
  "name": "Rajesh Traders",
  "email": "orders@rajeshtraders.in",
  "company": "Rajesh Traders Pvt Ltd",
  "phone": "+91 99887 76655",
  "address": "45 MG Road",
  "city": "Pune",
  "state": "Maharashtra",
  "country": "India",
  "postalCode": "411001",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "isActive": true
}
```
`email` required, lowercased automatically. Everything else optional/nullable.

### GET /customers/:customerId
### PATCH /customers/:customerId
### DELETE /customers/:customerId

---

## 8. Suppliers  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /suppliers
Query: `warehouseId`, `isActive`, `search`, `page`, `limit`.

### POST /suppliers
**Body**
```json
{
  "companyName": "Hindustan Unilever",
  "contactName": "Suresh Kumar",
  "email": "supply@hul.com",
  "phone": "+91 88776 65544",
  "address": "1 Corporate Park",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "postalCode": "400001",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "isActive": true
}
```
`companyName` and `email` required.

### GET /suppliers/:supplierId
### PATCH /suppliers/:supplierId
### DELETE /suppliers/:supplierId

---

## 9. Products  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /products
Query: `categoryId`, `brandId`, `supplierId`, `warehouseId`, `isActive`, `search`, `page`, `limit`.

### POST /products
**Body**
```json
{
  "name": "Coca-Cola 500ml Bottle",
  "sku": "CC-500ML",
  "barcode": "8901063050017",
  "description": "Chilled ready-to-serve cola",
  "categoryId": "65a1b2c3d4e5f60708090a0d",
  "brandId": "65a1b2c3d4e5f60708090a0e",
  "supplierId": "65a1b2c3d4e5f60708090a0f",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "unitType": "PIECE",
  "price": 35,
  "cost": 22,
  "isActive": true
}
```
`sku` uppercased. `unitType`: `PIECE` | `KILOGRAM` | `GRAM` | `LITER` | `MILLILITER` | `METER` | `BOX` | `CARTON` | `PACKET`. `price`/`cost` optional or null.

**Response 201**
```json
{
  "success": true, "statusCode": 201, "message": "Product created successfully",
  "data": {
    "_id": "65a1b2c3d4e5f60708090a10",
    "name": "Coca-Cola 500ml Bottle",
    "sku": "CC-500ML",
    "barcode": "8901063050017",
    "categoryId": "65a1b2c3d4e5f60708090a0d",
    "brandId": "65a1b2c3d4e5f60708090a0e",
    "supplierId": "65a1b2c3d4e5f60708090a0f",
    "warehouseId": "65a1b2c3d4e5f60708090a0b",
    "unitType": "PIECE",
    "price": 35,
    "cost": 22,
    "isActive": true,
    "status": "ACTIVE",
    "createdAt": "2026-08-01T10:00:00.000Z",
    "updatedAt": "2026-08-01T10:00:00.000Z"
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```
**409** on duplicate SKU/barcode.

### GET /products/:productId
### PATCH /products/:productId
### DELETE /products/:productId

---

## 10. Inventory  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /inventory
Query: `productId`, `warehouseId`, `isActive`, `search`, `page`, `limit`.

### POST /inventory
**Body**
```json
{
  "productId": "65a1b2c3d4e5f60708090a10",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "quantity": 150,
  "reservedQuantity": 10,
  "damagedQuantity": 2,
  "minStock": 50,
  "maxStock": 500,
  "reorderPoint": 30,
  "batchNumber": "BATCH-2026-001",
  "lotNumber": "LOT-07",
  "expiryDate": "2027-06-30T00:00:00.000Z",
  "unitCost": 22,
  "isActive": true
}
```
**Response 201:** created inventory record. **409** if the same product+warehouse already has inventory (you cannot create a duplicate; update instead).

### GET /inventory/:inventoryId
### PATCH /inventory/:inventoryId
Any subset of create fields (adjust quantities, batch/lot, expiry, unit cost).

### DELETE /inventory/:inventoryId

### GET /inventory/movements
Query: `productId`, `warehouseId`, `type`, `from` (date), `to` (date), `page`, `limit`.

`type` (InventoryMovementType): `PURCHASE_RECEIVED` | `SALES_ISSUED` | `TRANSFER_IN` | `TRANSFER_OUT` | `ADJUSTMENT_INCREASE` | `ADJUSTMENT_DECREASE` | `DAMAGE` | `EXPIRY` | `RETURN_IN` | `RESERVED` | `RESERVATION_RELEASED` | `SALE_CANCELLED_RESTOCK`.

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Inventory movements retrieved",
  "data": [
    {
      "_id": "65a1b2c3d4e5f60708090a11",
      "inventoryId": "65a1b2c3d4e5f60708090a10",
      "productId": "65a1b2c3d4e5f60708090a10",
      "warehouseId": "65a1b2c3d4e5f60708090a0b",
      "type": "PURCHASE_RECEIVED",
      "quantity": 150,
      "referenceType": "PURCHASE_ORDER",
      "referenceId": "65a1b2c3d4e5f60708090a12",
      "batchNumber": "BATCH-2026-001",
      "createdAt": "2026-08-01T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /inventory/batches
Query: `productId`, `warehouseId`, `status` (`valid` | `expiring` | `expired`).

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Inventory batches retrieved",
  "data": [
    {
      "_id": "65a1b2c3d4e5f60708090a13",
      "productId": "65a1b2c3d4e5f60708090a10",
      "warehouseId": "65a1b2c3d4e5f60708090a0b",
      "batchNumber": "BATCH-2026-001",
      "lotNumber": "LOT-07",
      "quantity": 150,
      "unitCost": 22,
      "expiryDate": "2027-06-30T00:00:00.000Z",
      "status": "valid",
      "daysToExpiry": 333,
      "createdAt": "2026-08-01T10:00:00.000Z"
    }
  ],
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /inventory/valuation
Query: `productId`, `warehouseId`, `method` (`FIFO` | `LIFO` | `AVERAGE`, default `AVERAGE`).

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Inventory valuation calculated",
  "data": {
    "method": "AVERAGE",
    "totalQuantity": 150,
    "totalValue": 3300,
    "currency": "INR",
    "items": [
      {
        "productId": "65a1b2c3d4e5f60708090a10",
        "productName": "Coca-Cola 500ml Bottle",
        "sku": "CC-500ML",
        "warehouseId": "65a1b2c3d4e5f60708090a0b",
        "quantity": 150,
        "unitCost": 22,
        "totalCost": 3300
      }
    ]
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

---

## 11. Purchase Orders  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /purchase-orders
Query: `supplierId`, `warehouseId`, `status`, `search`, `page`, `limit`.

### POST /purchase-orders
**Body**
```json
{
  "orderNumber": "PO-2026-0001",
  "supplierId": "65a1b2c3d4e5f60708090a0f",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "items": [
    { "productId": "65a1b2c3d4e5f60708090a10", "quantity": 200, "unitPrice": 22 }
  ],
  "status": "APPROVED",
  "expectedArrival": "2026-08-15T10:00:00.000Z",
  "notes": "Standard restock"
}
```
`status` (PurchaseOrderStatus): `DRAFT` | `PENDING_APPROVAL` | `APPROVED` | `PARTIALLY_RECEIVED` | `RECEIVED` | `CANCELLED` | `REJECTED`.

**Response 201:** created PO with `totalAmount` (sum of quantity × unitPrice), item-level `receivedQuantity`, and timestamps.

### GET /purchase-orders/:purchaseOrderId
### PATCH /purchase-orders/:purchaseOrderId
Any subset. Update `status` to move the workflow (e.g. `DRAFT` → `APPROVED` → `RECEIVED`).

### DELETE /purchase-orders/:purchaseOrderId

---

## 12. Sales Orders  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /sales-orders
Query: `customerId`, `warehouseId`, `status`, `orderNumber`, `page`, `limit`.

### POST /sales-orders
**Body**
```json
{
  "orderNumber": "SO-2026-0001",
  "customerId": "65a1b2c3d4e5f60708090a14",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "items": [
    { "productId": "65a1b2c3d4e5f60708090a10", "quantity": 20, "unitPrice": 35, "totalPrice": 700 }
  ],
  "status": "CONFIRMED",
  "expectedDelivery": "2026-08-10T10:00:00.000Z",
  "notes": "Urgent delivery"
}
```
`status` (SalesOrderStatus): `PENDING` | `CONFIRMED` | `PICKING` | `PACKED` | `SHIPPED` | `PARTIALLY_DELIVERED` | `DELIVERED` | `CANCELLED` | `RETURNED`.

**Response 201:** created SO with `totalAmount`, shipping/payment status defaults, timestamps.

### GET /sales-orders/:salesOrderId
### PATCH /sales-orders/:salesOrderId
Accepts: `customerId`, `warehouseId`, `items`, `status`, `expectedDelivery`, `shippedAt`, `deliveredAt`, `notes`.

### DELETE /sales-orders/:salesOrderId

---

## 13. Returns  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /returns
Query: `salesOrderId`, `customerId`, `warehouseId`, `status`, `search`, `page`, `limit`.

### POST /returns
**Body**
```json
{
  "returnNumber": "RET-2026-0001",
  "salesOrderId": "65a1b2c3d4e5f60708090a15",
  "customerId": "65a1b2c3d4e5f60708090a14",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "items": [
    {
      "productId": "65a1b2c3d4e5f60708090a10",
      "quantity": 3,
      "reason": "DAMAGED",
      "notes": "Bottles damaged in transit"
    }
  ],
  "status": "REQUESTED",
  "notes": "Received by courier"
}
```
`reason` (ReturnReason): `DAMAGED` | `WRONG_ITEM` | `DEFECTIVE` | `EXPIRED` | `NOT_AS_DESCRIBED` | `CUSTOMER_REJECTION` | `DUPLICATE` | `OTHER`.
`status` (ReturnStatus): `REQUESTED` | `APPROVED` | `REJECTED` | `IN_TRANSIT` | `RECEIVED` | `INSPECTED` | `RESTOCKED` | `COMPLETED`.

**Response 201:** created return with items, `totalQuantity`, status timestamps.

### GET /returns/:returnId
### PATCH /returns/:returnId
### DELETE /returns/:returnId

---

## 14. Reservations  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`; expire-overdue: `ADMIN`, `WAREHOUSE_MANAGER`)

### GET /reservations
Query: `warehouseId`, `customerId`, `status`, `search`, `page`, `limit`.

### POST /reservations
**Body**
```json
{
  "reservationNumber": "RES-2026-0001",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "customerId": "65a1b2c3d4e5f60708090a14",
  "items": [
    {
      "productId": "65a1b2c3d4e5f60708090a10",
      "quantity": 10,
      "notes": "Hold for customer pickup"
    }
  ],
  "status": "ACTIVE",
  "expiresAt": "2026-08-07T18:00:00.000Z",
  "notes": "Customer will collect Friday"
}
```
`status` (ReservationStatus): `ACTIVE` | `FULFILLED` | `RELEASED` | `EXPIRED` | `CANCELLED`.
Reserving increments the product's `reservedQuantity`; a distributed Redis lock prevents overselling.

**Response 201:** created reservation; `data.items[]` show `reservedAt`.

### POST /reservations/expire-overdue
No body. Expires all `ACTIVE` reservations past their `expiresAt`, releases reserved stock, creates `RESERVATION_RELEASED` movements.

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Overdue reservations expired",
  "data": { "expired": 2 },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### POST /reservations/:reservationId/release
Releases the reserved quantity back to available stock.
**Response 200:** `"message": "Reservation released successfully"`, `data` = updated reservation.

### GET /reservations/:reservationId
### PATCH /reservations/:reservationId
### DELETE /reservations/:reservationId

---

## 15. Damages  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /damages
Query: `warehouseId`, `search`, `page`, `limit`.

### POST /damages
**Body**
```json
{
  "damageNumber": "DMG-2026-0001",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "items": [
    {
      "productId": "65a1b2c3d4e5f60708090a10",
      "quantity": 2,
      "reason": "Shelf collapse",
      "notes": "Crushed cartons"
    }
  ],
  "notes": "Reported by shift supervisor"
}
```

### GET /damages/:damageId
### PATCH /damages/:damageId
### DELETE /damages/:damageId

---

## 16. Transfers  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /transfers
Query: `sourceWarehouseId`, `destinationWarehouseId`, `status`, `search`, `page`, `limit`.

### POST /transfers
**Body**
```json
{
  "transferNumber": "TR-2026-0001",
  "sourceWarehouseId": "65a1b2c3d4e5f60708090a0b",
  "destinationWarehouseId": "65a1b2c3d4e5f60708090a16",
  "items": [
    {
      "productId": "65a1b2c3d4e5f60708090a10",
      "quantity": 50,
      "notes": "Rebalance stock"
    }
  ],
  "status": "PENDING",
  "shippedAt": null,
  "receivedAt": null,
  "notes": "Move to storage warehouse"
}
```
`status` (TransferStatus): `PENDING` | `APPROVED` | `IN_TRANSIT` | `RECEIVED` | `PARTIALLY_RECEIVED` | `CANCELLED`.

**Status workflow via PATCH:** `PENDING` → `APPROVED` → `IN_TRANSIT` (set `shippedAt`) → `RECEIVED` (set `receivedAt`), or `CANCELLED`. Source must differ from destination.

### GET /transfers/:transferId
### PATCH /transfers/:transferId
### DELETE /transfers/:transferId

---

## 17. Adjustments  (create/update: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`; delete: `ADMIN`)

### GET /adjustments
Query: `warehouseId`, `productId`, `status`, `type`, `search`, `page`, `limit`.

### POST /adjustments
**Body**
```json
{
  "adjustmentNumber": "ADJ-2026-0001",
  "warehouseId": "65a1b2c3d4e5f60708090a0b",
  "productId": "65a1b2c3d4e5f60708090a10",
  "quantity": 5,
  "type": "PHYSICAL_COUNT",
  "status": "PENDING",
  "reason": "Cycle count variance",
  "notes": "Counted 155, system showed 150",
  "approvedAt": null
}
```
`type` (AdjustmentType): `PHYSICAL_COUNT` | `DAMAGE` | `EXPIRY` | `MANUAL` | `LOSS` | `FOUND`.
`status` (AdjustmentStatus): `PENDING` | `APPROVED` | `REJECTED` | `APPLIED` | `CANCELLED`.

**Workflow via PATCH:** `PENDING` → `APPROVED` (set `approvedAt`) → `APPLIED` (adjusts stock, records movement). `PENDING` → `REJECTED`. `LOSS`/`DAMAGE`/`EXPIRY` decrease stock; `FOUND` increases; `PHYSICAL_COUNT`/`MANUAL` uses sign of `quantity`.

### GET /adjustments/:adjustmentId
### PATCH /adjustments/:adjustmentId
### DELETE /adjustments/:adjustmentId

---

## 18. Notifications  (any authenticated user; scoped to self)

### GET /notifications
Query: `unreadOnly=true|false`, `page`, `limit`.

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Notifications retrieved",
  "data": [
    {
      "_id": "65a1b2c3d4e5f60708090a17",
      "userId": "65a1b2c3d4e5f60708090a0b",
      "type": "WARNING",
      "channel": "IN_APP",
      "title": "Low stock alert",
      "message": "CC-500ML is below reorder point",
      "data": { "productId": "65a1b2c3d4e5f60708090a10" },
      "read": false,
      "readAt": null,
      "createdAt": "2026-08-01T09:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```
`type`: `INFO` | `SUCCESS` | `WARNING` | `ERROR`.

### POST /notifications/mark-all-read
**Response 200:** `"message": "All notifications marked as read"`, `data: { updated: 3 }`.

### PATCH /notifications/:notificationId/read
**Response 200:** `"message": "Notification marked as read"`, `data` = notification.

### DELETE /notifications/:notificationId

---

## 19. Dashboard

### GET /dashboard/overview  (`ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`, `AUDITOR`)
**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Dashboard overview",
  "data": {
    "totalProducts": 150,
    "totalWarehouses": 2,
    "totalCustomers": 45,
    "totalSuppliers": 12,
    "totalPurchaseOrders": 80,
    "totalSalesOrders": 240,
    "inventoryValue": 1560000,
    "lowStockItems": 6,
    "outOfStockItems": 3,
    "openReservations": 4,
    "pendingTransfers": 2,
    "recentMovements": []
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

---

## 20. Audit Logs  (`ADMIN`, `AUDITOR` only)

### GET /audit-logs
Query: `action`, `entity`, `actorId`, `actorEmail`, `entityId`, `from`, `to`, `search`, `page`, `limit`.

`action` (AuditAction): `CREATE` | `UPDATE` | `DELETE` | `LOGIN` | `LOGOUT` | `APPROVE` | `REJECT` | `VIEW` | `EXPORT` | `DOWNLOAD`.
`entity` (EntityName): `USER` | `WAREHOUSE` | `PRODUCT` | `CATEGORY` | `BRAND` | `SUPPLIER` | `CUSTOMER` | `INVENTORY` | `PURCHASE_ORDER` | `SALES_ORDER` | `RESERVATION` | `TRANSFER` | `ADJUSTMENT` | `DAMAGE` | `RETURN` | `SETTING`.

**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Audit logs retrieved",
  "data": [
    {
      "_id": "65a1b2c3d4e5f60708090a18",
      "actorId": "65a1b2c3d4e5f60708090a0b",
      "actorEmail": "rakesh@example.com",
      "action": "CREATE",
      "entity": "PRODUCT",
      "entityId": "65a1b2c3d4e5f60708090a10",
      "changes": { "name": "Coca-Cola 500ml Bottle" },
      "metadata": { "ip": "::1", "userAgent": "PostmanRuntime/7.37.0" },
      "createdAt": "2026-08-01T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /audit-logs/:auditLogId

---

## 21. Barcode  (any authenticated user)

### POST /barcode/generate — returns PNG image (binary)
**Body**
```json
{
  "data": "8901063050017",
  "format": "code128",
  "width": 300,
  "height": 80,
  "includeText": true
}
```
`format`: `code128` | `ean13` | `upca` | `code39` | `gs1_128`.
**Response:** `200` image/png (raw file — no JSON envelope). In Postman, add a `Send and Download`/save to get the PNG.

### POST /barcode/qr — returns PNG QR image (binary)
**Body**
```json
{
  "data": "https://smartwms.app/product/65a1b2c3d4e5f60708090a10",
  "width": 300,
  "margin": 4
}
```
`width` 64–1024, `margin` 0–20.

### GET /barcode/product/:productId — PNG barcode for a product (uses product barcode or SKU)
### GET /barcode/product/:productId/qr — PNG QR for a product
### POST /barcode/validate
**Body**
```json
{ "data": "8901063050017" }
```
**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Barcode valid",
  "data": { "valid": true, "value": "8901063050017" },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

---

## 22. Reports  (`ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`, `AUDITOR`)

`format` (query): `json` (default) | `csv` | `excel` | `pdf`. Non-`json` formats stream a file download.

### GET /reports/inventory
Query: `warehouseId`, `categoryId`, `status` (`IN_STOCK` | `LOW_STOCK` | `OUT_OF_STOCK` | `DAMAGED` | `EXPIRED`), `format`.

**Response (JSON)**
```json
{
  "success": true, "statusCode": 200, "message": "Inventory report",
  "data": {
    "rows": [
      {
        "productId": "65a1b2c3d4e5f60708090a10",
        "productName": "Coca-Cola 500ml Bottle",
        "sku": "CC-500ML",
        "category": "Beverages",
        "warehouse": "Mumbai Central Warehouse",
        "quantity": 150,
        "reservedQuantity": 10,
        "damagedQuantity": 2,
        "unitCost": 22,
        "totalValue": 3300,
        "status": "IN_STOCK"
      }
    ],
    "summary": { "totalQuantity": 150, "totalValue": 3300 }
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /reports/sales
Query: `from`, `to`, `warehouseId`, `status`, `format`.
**Response:** `rows[]` (orderNumber, customer, date, items, amount, status) + summary (orders, revenue).

### GET /reports/purchases
Query: `from`, `to`, `supplierId`, `warehouseId`, `status`, `format`.
**Response:** `rows[]` + summary.

### GET /reports/stock-movements
Query: `warehouseId`, `productId`, `type`, `from`, `to`, `format`.
**Response:** `rows[]` (date, product, type, quantity, reference).

### GET /reports/low-stock
**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Low stock report",
  "data": [
    {
      "productId": "65a1b2c3d4e5f60708090a10",
      "productName": "Coca-Cola 500ml Bottle",
      "sku": "CC-500ML",
      "warehouse": "Mumbai Central Warehouse",
      "quantity": 20,
      "minStock": 50,
      "reorderPoint": 30,
      "missingQuantity": 10
    }
  ],
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /reports/warehouses
**Response:** warehouse summary rows (name, totalProducts, totalValue, utilization %, lowStockCount).

---

## 23. Analytics  (`ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`, `AUDITOR`)

Shared query params: `warehouseId`, `from`, `to`, `period` (`day`|`week`|`month`), `limit` (1–100).

### GET /analytics/overview
**Response 200**
```json
{
  "success": true, "statusCode": 200, "message": "Analytics overview",
  "data": {
    "revenue": 325000,
    "orders": 240,
    "averageOrderValue": 1354,
    "inventoryValue": 1560000,
    "lowStockCount": 6,
    "outOfStockCount": 3,
    "damagedCount": 2
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### GET /analytics/sales-trend
Query adds `period`. **Response:** `data: { period: "day", points: [ { label: "2026-08-01", revenue: 12000, orders: 8 } ] }`.

### GET /analytics/top-products
Query adds `limit`. **Response:** `data: [ { productId, productName, sku, quantitySold, revenue } ]`.

### GET /analytics/order-status
**Response:** `data: [ { status: "DELIVERED", count: 180 }, { status: "PENDING", count: 20 } ]`.

### GET /analytics/warehouse-performance
**Response:** rows per warehouse (utilization, inventory value, low stock, movements).

### GET /analytics/inventory-valuation
**Response:** valuation rows per warehouse (value, quantity, count).

### GET /analytics/dead-stock
Query: `days` (no movement), `warehouseId`. **Response:** rows (product, lastMovementAt, daysSinceMovement, quantity).

---

## 24. Settings  (list/get: any role; upsert/update: `ADMIN`, `WAREHOUSE_MANAGER`; delete: `ADMIN`)

### GET /settings
Query: `group`, `includeSecrets=true` (Admin only should use).

### POST /settings
**Body**
```json
{
  "key": "company.name",
  "group": "general",
  "value": "SmartWMS Pvt Ltd",
  "label": "Company Name",
  "description": "Shown on documents",
  "isSecret": false
}
```
`key` format: `^[a-zA-Z0-9._-]+$`, 2–100 chars. Upserts by `key`+`group`.

### GET /settings/key/:key
### GET /settings/group/:group
### PATCH /settings/:settingId
**Body**
```json
{ "value": "SmartWMS India Pvt Ltd" }
```
### DELETE /settings/:settingId

---

## 25. Uploads  (delete: `ADMIN`, `WAREHOUSE_MANAGER`, `INVENTORY_MANAGER`)

Multipart uploads. Allowed mime types + max size (MB) come from env (`UPLOAD_ALLOWED_MIME`, `UPLOAD_MAX_SIZE_MB`).

### POST /uploads/single  (multipart/form-data)
Form fields: `file` (binary, required), `purpose` (optional string).
**Response 201**
```json
{
  "success": true, "statusCode": 201, "message": "File uploaded successfully",
  "data": {
    "_id": "65a1b2c3d4e5f60708090a19",
    "filename": "1690000000000-abc123-invoice.pdf",
    "originalName": "invoice.pdf",
    "mimeType": "application/pdf",
    "size": 245760,
    "purpose": "invoice",
    "url": "http://localhost:5000/api/v1/uploads/65a1b2c3d4e5f60708090a19/download",
    "createdAt": "2026-08-01T10:00:00.000Z"
  },
  "timestamp": "2026-08-01T10:00:00.000Z"
}
```

### POST /uploads/multiple  (multipart/form-data)
Form fields: `files` (binary, multiple, max 10), `purpose` (optional).
**Response 201:** array of upload objects (shape as above).

### GET /uploads
Query: `purpose`, `page`, `limit`.

### GET /uploads/:uploadId/download — streams the file
### DELETE /uploads/:uploadId

---

## 26. Endpoint Summary Table

| # | Method | Path | Roles (beyond any authenticated) | Body required |
|---|---|---|---|---|
| 1 | GET | /health | public | – |
| 2 | GET | /health/live | public | – |
| 3 | POST | /auth/register | public | yes |
| 4 | POST | /auth/login | public | yes |
| 5 | POST | /auth/refresh | public | yes (or cookie) |
| 6 | POST | /auth/logout | – | yes |
| 7 | POST | /auth/logout-all | – | – |
| 8 | POST | /auth/verify-email | public | yes |
| 9 | POST | /auth/resend-verification | public | yes |
| 10 | POST | /auth/forgot-password | public | yes |
| 11 | POST | /auth/reset-password | public | yes |
| 12 | POST | /auth/change-password | – | yes |
| 13 | POST | /auth/otp/send | public | yes |
| 14 | POST | /auth/otp/verify | public | yes |
| 15 | GET | /auth/me | – | – |
| 16 | GET | /auth/sessions | – | – |
| 17 | DELETE | /auth/sessions/:sessionId | – | – |
| 18 | CRUD | /users | C/U: ADMIN, WAREHOUSE_MANAGER; D: ADMIN | yes |
| 19 | CRUD+ | /warehouses | C/U: ADMIN, WAREHOUSE_MANAGER; D/default: ADMIN | yes |
| 20 | CRUD+ | /categories (+/tree) | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 21 | CRUD | /brands | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 22 | CRUD | /customers | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 23 | CRUD | /suppliers | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 24 | CRUD | /products | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 25 | CRUD+ | /inventory (+movements, batches, valuation) | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 26 | CRUD | /purchase-orders | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 27 | CRUD | /sales-orders | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 28 | CRUD | /returns | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 29 | CRUD+ | /reservations (+expire-overdue, release) | C/U/release: ADMIN, WM, IM; expire: ADMIN, WM; D: ADMIN | yes |
| 30 | CRUD | /damages | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 31 | CRUD | /transfers | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 32 | CRUD | /adjustments | C/U: ADMIN, WM, IM; D: ADMIN | yes |
| 33 | CRUD | /notifications | self only | – |
| 34 | GET | /dashboard/overview | ADMIN, WM, IM, AUDITOR | – |
| 35 | GET | /audit-logs | ADMIN, AUDITOR | – |
| 36 | POST/GET | /barcode/generate, /qr, /validate, /product/:id[/qr] | any | generate/qr/validate yes |
| 37 | GET | /reports/* | ADMIN, WM, IM, AUDITOR | – |
| 38 | GET | /analytics/* | ADMIN, WM, IM, AUDITOR | – |
| 39 | CRUD | /settings | upsert/update: ADMIN, WM; delete: ADMIN | upsert/update yes |
| 40 | CRUD | /uploads | delete: ADMIN, WM, IM | single/multiple yes |

**Test flow for a fresh setup:** login → create warehouse → create category → create brand → create supplier → create customer → create product → create inventory (with batch/unitCost) → create purchase order → create sales order → try reservations/returns/transfers/adjustments/damages → check reports/analytics/dashboard → audit logs → barcode.

*Generated from `backend/src/modules/*/` routes, validations, and controllers on 2026-08-01.*
