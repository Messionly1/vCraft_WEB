# vCraft – Triển lãm số làng quạt Chàng Sơn

Nhóm 7 · INT3306 Fall 2026. Đặc tả nằm ở `docs/` (đọc `context.md` trước), kế hoạch ở `docs/06-tasks.md`.

## Yêu cầu

- Node.js **20** (≥ 20.19), npm 10
- Docker (PostgreSQL 16 + Redis 7). Không có Docker thì vẫn chạy được web và unit test; API báo `degraded`.

## Chạy lần đầu

```bash
npm install                          # cài cho cả apps/api và apps/web
npm run db:up                        # docker compose: db (5432), redis (6379)
cp apps/api/.env.example apps/api/.env
npm run db:deploy -w apps/api        # áp migration (prisma/migrations)
npm run seed -w apps/api             # dữ liệu demo: các xưởng thật trong prisma/seed/assets/workshops (mỗi module tự thêm seed của mình)
npm run seed -w apps/api -- --perf   # đủ 50 hộ / 500 sản phẩm để đo NFR-01.1 (design §12.1)
```

Mở hai terminal:

```bash
npm run dev:api     # http://localhost:3000/api/v1/health
npm run dev:web     # http://localhost:5173 (proxy /api/v1 và /media sang api)
```

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run lint` · `npm run format` | ESLint · Prettier toàn repo |
| `npm run typecheck` · `npm test` · `npm run build` | Cho cả hai app |
| `npm run contract:check` | `prisma validate` + `redocly lint docs/contracts/openapi.yaml` |
| `npm run gen:api-types` | Sinh lại kiểu TypeScript từ `openapi.yaml` (api và web). Chạy sau mỗi thay đổi hợp đồng |
| `npm run db:migrate -w apps/api` | Tạo migration mới (chỉ qua PR hợp đồng, design §13) |
| `docker compose -f docker-compose.test.yml up -d` | DB / Redis cho integration test (cổng 5433 / 6380) |
| `python -X utf8 tools/gen-errors.py` | Sinh lại `<mod>.errors.ts` từ danh mục lỗi SRS §10 |

## Cấu trúc

```
apps/api      Express + Prisma. src/modules/<mod>/ theo 4 lớp route → controller → service → repository
              (mẫu: src/modules/_template). Module khác chỉ gọi qua index.ts (design §3.3)
apps/web      React + Vite + Tailwind. src/features/<mod>/routes.tsx; dùng chung ở src/shared/
docs/         Đặc tả (00 … 06) và hợp đồng docs/contracts/openapi.yaml
tools/        Script sinh mã từ đặc tả
```

## Sự cố thường gặp

- **Vitest báo `Cannot read properties of undefined (reading 'config')` trên Windows**: terminal đang ở `c:\…` (chữ thường). Mở terminal mới ở `C:\…` (chữ hoa) rồi chạy lại. CI không bị.
- **`npm install` lỗi `edgesOut`**: thường do lệch peer dependency khi đổi phiên bản gói. Giữ đúng phiên bản đã ghim trong `package.json`.
