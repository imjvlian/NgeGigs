# Kontrak API NgeGig

> Status: **stub Step 1** — akan dilengkapi di Step 2 (kontrak API) sebelum fitur dibangun.

## Konvensi

- Base URL: `http://<host>:4000/api/v1`
- Format respons sukses: `{ "success": true, "data": ... }`
- Format error: `{ "success": false, "error": { "code": "...", "message": "..." } }`
- Auth: `Authorization: Bearer <accessToken>` (JWT akses + refresh rotation)
- Claim/submit/withdraw wajib header:
  - `Idempotency-Key: <uuid>`
  - `X-Device-Fingerprint: <fingerprint>`

## Endpoint yang direncanakan

| Area | Endpoint |
|---|---|
| Auth | `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/refresh`, `POST /auth/logout` |
| Tasks | `GET /tasks?type=&q=&minReward=&holdHours=&status=`, `GET /tasks/:id`, `POST /tasks`, `PATCH /tasks/:id` |
| Claims | `POST /tasks/:id/claim`, `POST /tasks/:id/submit`, `GET /advertiser/submissions`, `POST /submissions/:id/review` |
| Uploads | `POST /uploads/presign` |
| Wallet | `GET /wallet`, `POST /wallet/topup`, `POST /wallet/withdraw`, `GET /wallet/transactions`, `GET /wallet/withdrawals` |
| Webhooks | `POST /webhooks/midtrans` |
