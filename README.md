# NgeGig

MVP mobile app (Expo + React Native + TypeScript) yang terhubung ke backend
Node.js/Express + TypeScript + MongoDB. Tiga pilar: **Lowongan**, **Micro-Gig**
(escrow), dan **Task Iklan** (CPA dengan masa hold).

- Package Android / bundle ID iOS: `com.devbyjvlian.ngegig`
- Brand: dark mode monochrome + aksen lime neon `#C6FF32`

## Struktur

```text
ngegig/
├── mobile/    Expo SDK 58 + Expo Router (routes di mobile/src/app/)
├── backend/   Express + TypeScript + Mongoose
├── docs/      Kontrak API (docs/api-contract.md)
└── docker-compose.yml   MongoDB, Redis, MinIO lokal
```

## Prasyarat

- Node.js ≥ 20
- pnpm — aktifkan via corepack bila belum ada: `corepack enable` lalu `pnpm -v`
  (di Windows bila `corepack enable` gagal karena izin admin, pakai `corepack pnpm ...`)
- Docker (untuk MongoDB/Redis/MinIO lokal) — opsional untuk menjalankan `/health`

## Mulai (Step 1 — scaffold)

```bash
# 1. install semua workspace
pnpm install            # atau: corepack pnpm install

# 2. infrastruktur lokal (butuh Docker)
docker compose up -d    # MongoDB :27017, Redis :6379, MinIO :9000/:9001

# 3. backend → http://localhost:4000/health
cp backend/.env.example backend/.env
pnpm dev:backend

# 4. mobile
cp mobile/.env.example mobile/.env
pnpm dev:mobile
```

## Port lokal

| Service | Port |
|---|---|
| Backend | 4000 |
| MongoDB | 27017 |
| Redis | 6379 |
| MinIO API / Console | 9000 / 9001 |
| Expo dev server | 8081 |
