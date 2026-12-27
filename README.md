# vCraft – Triển lãm số làng quạt Chàng Sơn

Nhóm 7 · INT3306 Fall 2026. Đặc tả nằm ở `docs/` (đọc `context.md` trước), kế hoạch ở `docs/06-tasks.md`.

## Yêu cầu

- Node.js **20** (≥ 20.19), npm 10 trở lên
- Docker (PostgreSQL 16 + Redis 7). Không có Docker thì vẫn chạy được web và unit test; API báo `degraded`.
- Cổng trống: 5432 (PostgreSQL), 6379 (Redis), 3000 (API), 5173 (web).

## Chạy lần đầu

Chạy từ thư mục gốc của repo. Cách chạy này đã được thử từ một bản clone sạch ngày 23/12/2026: cài gói mất khoảng 2 phút, seed khoảng 45 giây.

```bash
npm ci                               # cài đúng phiên bản trong package-lock.json, cho cả apps/api và apps/web
npm run db:up                        # docker compose: db (5432), redis (6379)
cp apps/api/.env.example apps/api/.env
npm run db:deploy -w apps/api        # áp migration (prisma/migrations)
npm run seed -w apps/api             # dữ liệu demo: 10 xưởng công khai, ảnh trong prisma/seed/assets/workshops
```

- Dùng `npm ci`, không dùng `npm install`: npm 11 tự ghi lại `package-lock.json` (bỏ cờ `peer` / `devOptional`) dù không đổi gói nào.
- npm 11 có thể in cảnh báo `allow-scripts` cho `@prisma/client`, `prisma`, `bcrypt`, `esbuild`. Bỏ qua được: Prisma client vẫn được sinh qua `postinstall` của `apps/api`, còn `bcrypt` và `esbuild` dùng bản dựng sẵn.
- Cuối lần seed có in hai URL truy xuất, `K2 trace URL` và `K7 trace URL`. Đây là lô dùng ở kịch bản demo K2 và K7 (`docs/07-demo-script.md`).
- Mỗi lần seed đều **xóa rồi tạo lại** dữ liệu demo nhưng giữ nhật ký. Thêm `-- --reset-all` để xóa cả `AuditLog` và `StatusHistory`.
- `npm run seed -w apps/api -- --perf` thay bộ demo bằng bộ đo hiệu năng (50 hộ, 500 sản phẩm, NFR-01.1, design §12.1). Chỉ chạy khi đo; chạy lại `npm run seed -w apps/api` để quay về bộ demo.

### Tài khoản demo sau khi seed

Các tài khoản trong bảng dùng địa chỉ `<tên đăng nhập>@demo.vcraft.vn` và chung mật khẩu `ChangSonDemo3306!`. Mọi dòng trong bảng và hai tài khoản Admin bên dưới đã được thử đăng nhập ngày 23/12/2026.

| Tên đăng nhập | Trạng thái |
|---|---|
| `buyer1` … `buyer5` | Bên mua sỉ đang hoạt động |
| `buyer6` | Bên mua sỉ bị khóa |
| `artisan-cho1`, `artisan-cho2`, `artisan-cho3` | Chờ duyệt lần đầu, trong đó `artisan-cho1` nộp hôm nay |
| `artisan-tuchoi1` | Bị từ chối ở lần nộp đầu |
| `artisan-noplai1` | Hai lần bị từ chối, lần nộp thứ ba đang chờ duyệt |
| `artisan-admin1` | Admin tạo, đã duyệt, showroom Nháp, phải đổi mật khẩu |
| `quat-ba-thuan`, `quat-chang-son`, `quat-nghe-thuat-duong-van-doan`, `quat-tu-tam` | Xưởng đã duyệt, showroom công khai (4 xưởng thật, có xin phép) |
| `xuong-quat-hoa-an`, `xuong-quat-dong-sen`, `quat-mua-lua-dao`, `quat-giay-nep-gap`, `quat-que-gieng-lang`, `ho-vot-nan-bo-tre` | Xưởng đã duyệt, showroom công khai (6 xưởng hư cấu) |
| `artisan01` | Đã duyệt, showroom Nháp |
| `artisan51` | Đã duyệt, tài khoản bị khóa. Showroom "Xưởng quạt Hồng Sơn" bị ẩn (danh sách không có, `/showroom/xuong-quat-hong-son` trả 404); lô của hộ này dùng ở K7 |

Hai quản trị viên đăng nhập bằng `admin1@vcraft.local` và `admin2@vcraft.local`. Mật khẩu mặc định là `admin2026`, có thể đặt bằng `SEED_ADMIN_PASSWORD` trước lần seed đầu.

Mở hai terminal:

```bash
npm run dev:api     # http://localhost:3000/api/v1/health
npm run dev:web     # http://localhost:5173 (proxy /api/v1 và /media sang api)
```

Lần gọi `/health` đầu tiên sau khi API khởi động, hoặc sau một lúc không ai gọi, có thể báo `{"status":"degraded","db":false}`. Lý do: phép thử DB chỉ chờ 2 giây, trong khi Prisma phải mở lại kết nối tới PostgreSQL. Gọi lại sẽ thấy `{"status":"ok","db":true,"redis":true}`. Đã gặp trên Windows với Docker Desktop ngày 23/12.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run lint` · `npm run format` · `npm run format:check` | ESLint · Prettier toàn repo (sửa) · kiểm định dạng như CI |
| `npm run typecheck` · `npm test` · `npm run build` | Cho cả hai app |
| `npm run contract:check` | `prisma validate` + `redocly lint docs/contracts/openapi.yaml` |
| `npm run gen:api-types` | Sinh lại kiểu TypeScript từ `openapi.yaml` (api và web). Chạy sau mỗi thay đổi hợp đồng |
| `npm run db:migrate -w apps/api` | Tạo migration mới (chỉ qua PR hợp đồng, design §13) |
| `docker compose -f docker-compose.test.yml up -d` | DB / Redis cho integration test (cổng 15433 / 16380) |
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

## Triển khai bản demo (VPS)

Dùng Ubuntu 22.04 trở lên, Docker Engine và plugin Docker Compose v2.20.3 trở lên. Mở cổng TCP 80 và 443, trỏ bản ghi DNS A của tên miền demo đến IP công khai của VPS. Chốt tên miền trước khi in mã QR vì mã đã in giữ nguyên `PUBLIC_BASE_URL`.

**Khởi động lần đầu.** Chạy bằng Bash trên VPS. Repo đang để công khai nên VPS clone được mà không cần quyền. Nếu chuyển repo về private thì VPS cần deploy key chỉ đọc hoặc `gh auth login`. Hai lệnh `openssl` tạo riêng mật khẩu PostgreSQL và khóa JWT. Giữ lại `deploy/.env.prod` cho các lần cập nhật.

```bash
git clone https://github.com/Messionly1/vCraft_WEB.git ~/vcraft
cd ~/vcraft
read -rp 'Tên miền demo: ' DOMAIN
read -rp 'Email nhận thông báo chứng chỉ: ' EMAIL
umask 077
cp deploy/.env.prod.example deploy/.env.prod
sed -i -e "s/^DOMAIN=.*/DOMAIN=$DOMAIN/" -e 's/^NGINX_MODE=.*/NGINX_MODE=http/' \
  -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" \
  -e "s/^JWT_ACCESS_SECRET=.*/JWT_ACCESS_SECRET=$(openssl rand -hex 32)/" deploy/.env.prod
docker compose -f docker-compose.prod.yml up -d --build --wait
docker compose -f docker-compose.prod.yml run --rm certbot certonly --webroot \
  -w /var/www/certbot -d "$DOMAIN" --email "$EMAIL" --agree-tos --no-eff-email
```

Sau khi cấp chứng chỉ thành công, bật HTTPS, nạp dữ liệu demo rồi kiểm tra API. API tự áp dụng migration khi khởi động. Lệnh seed **xóa và tạo lại** dữ liệu demo: chỉ chạy lúc dựng lần đầu hoặc khi muốn đưa dữ liệu về trạng thái ban đầu.

```bash
sed -i 's/^NGINX_MODE=http$/NGINX_MODE=https/' deploy/.env.prod
docker compose -f docker-compose.prod.yml up -d --wait
docker compose -f docker-compose.prod.yml run --rm api node dist/prisma/seed/index.js
curl -fsS "https://$DOMAIN/api/v1/health"
```

**Cập nhật.** Chạy trong thư mục `~/vcraft`.

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build --wait
```

**Gia hạn chứng chỉ.** Thêm dòng sau bằng `crontab -e` của tài khoản triển khai. Giữ cổng 80 mở để Let's Encrypt đọc tệp xác minh.

```cron
17 3 * * * cd "$HOME/vcraft" && /usr/bin/docker compose -f docker-compose.prod.yml run --rm -T certbot renew --quiet && /usr/bin/docker compose -f docker-compose.prod.yml exec -T web nginx -s reload
```

**Kiểm tra HTTP trên Windows.** Từ thư mục repo với Docker Desktop đang chạy, tạo cấu hình cục bộ lần đầu bằng PowerShell. Các URL dùng cùng origin và cookie dùng được qua HTTP.

```powershell
$localConfig = (Get-Content -Raw deploy/.env.prod.example).Replace('DOMAIN=demo.example.org', 'DOMAIN=localhost').Replace('NGINX_MODE=https', 'NGINX_MODE=http').Replace('PUBLIC_BASE_URL=https://', 'PUBLIC_BASE_URL=http://').Replace('COOKIE_SECURE=true', 'COOKIE_SECURE=false')
$localConfig = $localConfig.Replace('replace-with-generated-hex', (node -p "require('crypto').randomBytes(32).toString('hex')")).Replace('replace-with-an-independent-generated-secret', (node -p "require('crypto').randomBytes(32).toString('hex')"))
[IO.File]::WriteAllText((Join-Path (Get-Location) 'deploy/.env.prod'), $localConfig)
docker compose -f docker-compose.prod.yml up -d --build --wait
docker compose -f docker-compose.prod.yml run --rm api node dist/prisma/seed/index.js
curl.exe -fsS http://localhost/api/v1/health
```

Mở `http://localhost`, chọn một xưởng có ảnh rồi tải lại trang showroom. Kiểm tra ảnh từ `/media/` tải thành công. Đăng nhập và tải lại trang một lần nữa để kiểm tra phiên.

### Khôi phục dữ liệu demo

Ngay sau lần seed đầu tiên, trước khi cho người dùng thao tác, lưu cơ sở dữ liệu và ảnh vào `deploy/snapshots/initial/`. Chạy từ thư mục gốc của repo.

| Thao tác | Bash (VPS) | PowerShell (laptop) |
| --- | --- | --- |
| Lưu bản ban đầu | `bash deploy/demo-snapshot.sh` | `.\deploy\demo-snapshot.ps1` |
| Khôi phục trước buổi demo | `bash deploy/demo-restore.sh` | `.\deploy\demo-restore.ps1` |

Cả hai lệnh nhận tên bản lưu làm đối số, mặc định là `initial`. Khôi phục sẽ đưa cả ảnh và nhật ký về thời điểm lưu, đồng thời xóa phiên đăng nhập và bộ nhớ đệm Redis. Mục tiêu với dữ liệu demo là ≤ 5 phút (NFR-11). Chạy thử trên thiết bị demo và xem số giây in ra sau khi kiểm tra sức khỏe API thành công.

### Cổng cố định cho QR (GitHub Pages)

`https://messionly1.github.io/vcraft/` là địa chỉ không đổi, tự chuyển người xem tới hệ thống đang chạy và giữ nguyên đường dẫn (`/vcraft/lo/<mã lô>` mở đúng trang lô). Dùng khi chưa có tên miền, để tem QR không phụ thuộc link tunnel. Mã nguồn: repo `Messionly1/vcraft`. Máy chạy hệ thống vẫn phải bật.

1. Trong `deploy/.env.prod`, đặt `PUBLIC_BASE_URL=https://messionly1.github.io/vcraft` và `WEB_ORIGIN=<URL tunnel>`, rồi chạy lại `docker compose -f docker-compose.prod.yml up -d --wait`. Mọi QR trong app sẽ dùng địa chỉ cổng.
2. Sửa `target.json` ở repo `Messionly1/vcraft` thành `{ "url": "<URL tunnel>" }`. Mỗi lần tunnel đổi link thì làm lại bước này và đổi `WEB_ORIGIN`. GitHub Pages cập nhật sau khoảng một phút, có lúc lâu hơn.
3. In tem: `node tools/demo/print-qr.mjs <URL tunnel> --public https://messionly1.github.io/vcraft`.

Mã lô được sinh ngẫu nhiên ở lần seed đầu tiên của một DB. Seed lại trên **cùng DB** (hoặc DB khôi phục từ bản lưu) thì giữ nguyên mã, tem đã in vẫn dùng được. Seed trên **DB trống** thì mã đổi, phải in lại.

### Dự phòng: Cloudflare Tunnel từ laptop

1. DNS của tên miền demo phải do Cloudflare quản lý. Trên laptop, chuẩn bị cùng phiên bản mã nguồn, sao chép thư mục `deploy/snapshots/initial/` từ VPS và tạo `deploy/.env.prod`. Giữ nguyên `DOMAIN`, `PUBLIC_BASE_URL=https://${DOMAIN}`, `COOKIE_SECURE=true` và `TRUST_PROXY=1`.
2. Trong bảng điều khiển Cloudflare Zero Trust, tạo một named tunnel cho laptop. Dán token vào `TUNNEL_TOKEN` trong `deploy/.env.prod` đặt `NGINX_MODE=tunnel` và `WEB_BIND=127.0.0.1` (chỉ cloudflared vào được nginx, máy trong LAN không gửi được `CF-Connecting-IP` giả). Từ thư mục gốc chạy `docker compose -f docker-compose.prod.yml --profile tunnel up -d --wait`. Nếu laptop đã có web image từ bản triển khai cũ, build lại bằng `docker compose -f docker-compose.prod.yml build web` trước khi khởi động.
3. Khi chuyển từ VPS, ghi lại IP rồi xóa bản ghi A của `DOMAIN` trên Cloudflare. Trong tunnel, thêm public hostname đúng bằng giá trị `DOMAIN`, chọn dịch vụ HTTP và URL `http://web:80`. Kiểm tra DNS có bản ghi CNAME của hostname này trỏ tới `<tunnel-id>.cfargotunnel.com`. Cloudflare tiếp nhận HTTPS và chuyển tiếp qua tunnel đến nginx.
4. Bản `initial` là dữ liệu ngay sau seed. Muốn mang theo dữ liệu mới nhất thì chạy `bash deploy/demo-snapshot.sh <tên>` trên VPS ngay trước buổi demo, sao chép `deploy/snapshots/<tên>/` sang laptop rồi khôi phục bằng tên đó. Chạy `.\deploy\demo-restore.ps1 [<tên>]` trên laptop, rồi quét thử một mã QR đã in bằng điện thoại. Mã vẫn dùng được vì URL công khai giữ nguyên. Để quay về VPS, gỡ public hostname và bản ghi CNAME của tunnel, rồi tạo lại bản ghi A với IP đã lưu.
