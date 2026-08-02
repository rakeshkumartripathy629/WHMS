# SmartWMS — Smart Warehouse Management System

A production-ready, enterprise warehouse management system with a REST API, real-time
socket updates, and a modern web console.

## Stack

| Layer     | Technology |
| --------- | ---------- |
| API       | Node.js 22, Express 4, TypeScript, MongoDB (Mongoose), Redis (ioredis) |
| Realtime  | Socket.IO (inventory, order and notification events) |
| Security  | JWT access/refresh rotation, httpOnly cookies, OTP, account lockout, rate limiting, RBAC, sanitization, audit trail |
| Web       | Next.js 15, React 19, TypeScript, Tailwind CSS, React Query, Zustand, Recharts, Socket.IO client |
| DevOps    | Docker, Docker Compose, Kubernetes manifests, GitHub Actions CI/CD |

## Repository layout

```
├── backend/        Express + TypeScript API (all 25 feature modules)
├── frontend/       Next.js 15 web console
├── kubernetes/     K8s manifests (kustomize)
├── .github/        CI/CD workflow
└── docker-compose.yml
```

## Feature modules (REST + Swagger)

auth, users, warehouses, brands, categories, customers, suppliers, products, inventory,
purchase-orders, sales-orders, returns, reservations, damages, transfers, notifications,
adjustments, dashboard, audit-logs, barcode, reports, analytics, settings, uploads, health.

Every module follows the same pattern: `model` → `repository` → `service` → `controller` →
`routes` (+ zod `validation`) and is registered in `backend/src/modules/index.ts`.

## Core inventory features

- **Distributed locking** — Redis lock per `productId:warehouseId` serializes concurrent stock
  mutations (reservations, issues, syncs) so stock can never be double-committed.
- **Batch / lot tracking** — inventory records carry `batchNumber`, `lotNumber`, `expiryDate` and
  `unitCost`; `GET /inventory/batches` lists them with `valid` / `expiring` / `expired` status.
- **FIFO / LIFO / AVERAGE valuation** — `GET /inventory/valuation?method=...` reports inventory
  value and COGS from the stock-movement ledger.
- **Reservation expiry scheduler** — a background job expires overdue reservations, releasing the
  held stock automatically (interval via `SCHEDULER_RESERVATION_EXPIRY_INTERVAL_SEC`).

## Quick start (Docker)

```bash
# 1. Configure secrets (optional; defaults are provided for local dev)
copy .env.example .env

# 2. Build and start all services (mongo, redis, api, web)
docker compose up --build -d

# 3. Seed the database (admin user + sample data)
docker compose exec api node dist/seed/index.js

# 4. Open the console and API docs
open http://localhost:3000        # Web console
open http://localhost:5000/api-docs  # Swagger
```

Seed login: `admin@smartwms.io` / `Admin@12345`

## Local development (without Docker)

Requirements: Node 20+, MongoDB, Redis.

```bash
# Backend
cd backend
cp .env.example .env    # point MONGO_URI / REDIS_HOST at your local instances
npm install
npm run seed            # optional: create admin + demo data
npm run dev             # http://localhost:5000

# Frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev             # http://localhost:3000
```

## Verification

```bash
cd backend && npm run typecheck && npm test && npm run build
cd frontend && npm run typecheck && npm run build
```

> Note: `tests/integration/auth.test.ts` requires a locally downloadable `mongod` binary
> (MongoMemoryServer). If it fails on your machine, run the remaining suites with
> `npm test -- --testPathIgnorePatterns="integration/auth"`.

## Documentation

- [Architecture](docs/architecture.md)
- [Database ERD](docs/erd.md)
- [Deployment guide](docs/deployment.md)
