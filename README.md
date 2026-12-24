# NgeGig

MVP mobile app (Expo + React Native + TypeScript). Tiga pilar: **Lowongan**,
**Gig**, dan **Cuan Cepet**. App bicara ke backend lewat `EXPO_PUBLIC_API_URL`
di `mobile/.env`. Backend di folder `backend/` sedang dormant (tidak aktif).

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
  pnpm hanya untuk backend. Folder `mobile/` memakai npm sendiri — alasannya:
  path panjang pnpm membuat build native Android gagal di Windows.
- Docker (untuk MongoDB/Redis/MinIO lokal) — opsional untuk menjalankan `/health`
- Java 17 hanya bila build Android langsung dari PC ini. Pastikan
  `java -version` menunjukkan 17 (bukan 8).

## Mulai (Step 1 — scaffold)

```bash
# 1. install backend (pnpm) dan mobile (npm)
corepack pnpm install
npm --prefix mobile install

# 2. mobile
cp mobile/.env.example mobile/.env
pnpm dev:mobile         # sama dengan: npm --prefix mobile run start
```

## Build ke HP Android (dev client)

Build native dari PC Windows ini bermasalah di batas panjang path Windows,
jadi build dev client lewat cloud Expo (EAS):

```bash
cd mobile
npx eas-cli@latest build --platform android --profile development
```

Setelah selesai, unduh APK dari link yang diberikan EAS, pasang di HP, lalu
jalankan server JS lokal:

```bash
npm --prefix mobile run start -- --dev-client
```

## Backend lokal (opsional, dormant)

```bash
docker compose up -d    # MongoDB :27017, Redis :6379, MinIO :9000/:9001
cp backend/.env.example backend/.env
pnpm dev:backend        # http://localhost:4000/health
```

## Port lokal

| Service | Port |
|---|---|
| Backend | 4000 |
| MongoDB | 27017 |
| Redis | 6379 |
| MinIO API / Console | 9000 / 9001 |
| Expo dev server | 8081 |
