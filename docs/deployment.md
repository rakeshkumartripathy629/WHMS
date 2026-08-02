# Deployment guide

## 1. Docker Compose (single host)

```bash
# Set production secrets
export JWT_ACCESS_SECRET=$(openssl rand -hex 32)
export JWT_REFRESH_SECRET=$(openssl rand -hex 32)
export CORS_WHITELIST=https://wms.example.com

# Build and start
docker compose up --build -d

# Seed once
docker compose exec api node dist/seed/index.js

# View logs
docker compose logs -f api web
```

Services:

| Service  | Port | Notes |
| -------- | ---- | ----- |
| mongodb  | 27017| Persistent volume `mongo-data` |
| redis    | 6379 | Append-only persistence |
| api      | 5000 | Health: `/api/v1/health/live` |
| web      | 3000 | Next.js standalone server |

## 2. Kubernetes (kustomize)

```bash
# 1. Replace placeholder secrets in kubernetes/secret.yaml
# 2. Point images in api.yaml / web.yaml to your GHCR image
# 3. Apply
kubectl apply -k kubernetes/
```

Key resources: `StatefulSet mongodb` + PVC, `Deployment redis` + PVC, `Deployment api` (2 replicas)
+ uploads PVC, `Deployment web` (2 replicas), `Ingress smart-wms` routing `/api` & `/socket.io` to
the API and `/` to the web console. Liveness/readiness probes are configured on both apps.

> Secrets note: `secret.yaml` contains placeholder values. For production use
> SealedSecrets, External Secrets Operator, or a cloud secret manager.

## 3. CI/CD (GitHub Actions)

`.github/workflows/ci.yml` runs on every push/PR:

1. **backend** — `npm ci` → lint → typecheck → tests → build.
2. **frontend** — `npm ci` → typecheck → build.
3. **docker** — verifies both images build.
4. **publish** (main only) — pushes `ghcr.io/<repo>/api` and `ghcr.io/<repo>/web` tagged
   `latest` + `${{ github.sha }}`.

Wire deployments to the published images (e.g. Argo CD, Flux, or kubectl image update).

## 4. Production checklist

- [ ] Strong `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (>= 32 chars, rotated).
- [ ] `NODE_ENV=production` (disables swagger in production if configured; verify).
- [ ] Scheduler tuning: `RESERVATION_EXPIRES_IN_MIN` (default 15),
  `SCHEDULER_RESERVATION_EXPIRY_INTERVAL_SEC` (default 60),
  `SCHEDULER_BATCH_EXPIRY_INTERVAL_SEC` (default 3600).
- [ ] HTTPS termination at the ingress; `CORS_WHITELIST` set to the console origin.
- [ ] MongoDB backups (e.g. `mongodump` cron or a managed service).
- [ ] Rate limiter tuned; audit log retention policy.
- [ ] File uploads pointed at S3-compatible storage for horizontal scaling.
- [ ] Run `npm audit` on both packages (CI does this implicitly via lockfile installs).
