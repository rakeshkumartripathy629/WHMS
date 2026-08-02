# Architecture

## System diagram

```mermaid
flowchart LR
    subgraph Client
        WEB[Next.js 15 Web Console]
    end

    subgraph Gateway
        NGINX[Ingress / Reverse Proxy]
    end

    subgraph Backend
        API[Express API - Port 5000]
        SOCK[Socket.IO Gateway]
        REDIS_CACHE[Redis - cache, OTP, denylist]
        WS_QUEUE[Redis Pub/Sub bus]
    end

    subgraph Storage
        MONGO[(MongoDB)]
        FILES[Upload volume / S3]
    end

    WEB -->|HTTPS| NGINX
    NGINX -->|/api| API
    NGINX -->|/socket.io| SOCK
    NGINX -->|/| WEB

    API --> MONGO
    API --> REDIS_CACHE
    API --> FILES
    API -->|events| WS_QUEUE
    SOCK -->|subscribe| WS_QUEUE
    SOCK -->|emit events| WEB
```

## Request flow

```mermaid
sequenceDiagram
    participant C as Web Console
    participant M as Express middleware chain
    participant S as Feature service
    participant DB as MongoDB
    participant R as Redis
    participant IO as Socket.IO

    C->>M: Request (Bearer token)
    M->>M: rate limit -> sanitize -> authenticate (JWT) -> authorize (RBAC) -> validate (zod)
    M->>S: validated input + actor
    S->>DB: business logic (repo layer)
    S->>DB: audit log write
    S->>R: cache/denylist ops
    S-->>M: response
    M-->>C: ApiResponse envelope { success, data, meta, message }
    S->>IO: emit (inventory:updated / order:updated / notification:new)
    IO-->>C: live update
```

## Layering

| Layer            | Location                              | Responsibility |
| ---------------- | ------------------------------------- | -------------- |
| Config           | `backend/src/config/*`                | env, mongo, redis, swagger, logger |
| Core             | `backend/src/core/*`                  | middlewares, responses, exceptions, events, interfaces |
| Shared           | `backend/src/shared/*`                | enums, services (jwt, otp, password, barcode, export, realtime, email), utils |
| Modules          | `backend/src/modules/*`               | one folder per feature (model → repo → service → controller → routes) |
| Frontend         | `frontend/src/*`                      | app router pages, ui kit, lib/api, stores, hooks |

## Key decisions

- **Refresh token rotation** — every refresh issues a new token pair and revokes the old session,
  enabling server-side session revocation.
- **Redis** — OTP storage, token denylist (logout-before-expiry), rate-limit counters, pub/sub for
  cross-instance socket fan-out.
- **Distributed inventory lock** — stock mutations are serialized per `productId:warehouseId`
  through a Redis lock (`inventoryLockService.withLock`) with a Lua release script, so concurrent
  reservation/issue/sync flows cannot double-consume stock.
- **Reservation expiry scheduler** — a periodic job (`schedulerService`, `reservation-expiry`)
  expires overdue `ACTIVE` reservations, releasing reserved stock and emitting
  `inventory.reservation_expired` events; the interval is configurable via
  `SCHEDULER_RESERVATION_EXPIRY_INTERVAL_SEC`.
- **Batch/lot & valuation** — inventory records carry `batchNumber`, `lotNumber`, `expiryDate` and
  `unitCost`; batch status (`valid`/`expiring`/`expired`) and FIFO/LIFO/AVERAGE valuation endpoints
  are served from `GET /inventory/batches` and `GET /inventory/valuation`.
- **Audit trail** — every mutating operation writes `before`/`after` state via `auditService.log`.
- **Stock movement ledger** — inventory create/update automatically records movements that feed the
  analytics (dead stock, valuations) and audit.
- **Real-time** — `socketManager` authenticates sockets with the access token and joins
  `user:<id>`, `warehouse:<id>`, and `role:ADMIN` rooms.
- **RBAC** — route-level `authorize(ROLES...)` guards across all modules.
