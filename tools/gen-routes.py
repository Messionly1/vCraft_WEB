"""Sinh features/<mod>/routes.tsx (trang giữ chỗ) và bảng route cho docs/05-ui-spec.md từ một bảng duy nhất.
CHỈ CHẠY MỘT LẦN khi dựng khung (TASK-SYS-03): chạy lại sẽ GHI ĐÈ routes.tsx.
Sau đó người phụ trách sửa tay routes.tsx của mình; đổi đường dẫn thì sửa cả bảng route trong 05-ui-spec.md.
Chạy: python -X utf8 tools/gen-routes.py > bảng.md
"""
import collections
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
OWN = {'home': 'Thắng', 'auth': 'Thắng', 'adm': 'Thắng', 'news': 'Thắng', 'map': 'Thắng', 'ntf': 'Thắng',
       'show': 'Trí', 'prod': 'Trí', 'batch': 'Trí', 'qr': 'Trí', 'rfq': 'Huy', 'bid': 'Huy'}
# (SCR, đường dẫn, tên màn hình, feature, quyền, task)
# quyền: public | auth | BUYER | ARTISAN | ARTISAN_UNAPPROVED | ADMIN
R = [
    ('SCR-01', '/', 'Trang chủ', 'home', 'public', 'TASK-SHOW-05'),
    ('SCR-02', '/showroom', 'Danh bạ hộ', 'show', 'public', 'TASK-SHOW-03'),
    ('SCR-03', '/showroom/:slug', 'Showroom', 'show', 'public', 'TASK-SHOW-03'),
    ('SCR-04', '/san-pham', 'Danh sách sản phẩm', 'prod', 'public', 'TASK-PROD-03'),
    ('SCR-05', '/san-pham/:productId', 'Chi tiết sản phẩm', 'prod', 'public', 'TASK-PROD-03'),
    ('SCR-06', '/lo/:code', 'Trang QR của lô', 'qr', 'public', 'TASK-QR-01'),
    ('SCR-07', '/ban-do', 'Bản đồ làng nghề', 'map', 'public', 'TASK-MAP-01'),
    ('SCR-08', '/tin-tuc', 'Danh sách tin tức', 'news', 'public', 'TASK-NEWS-01'),
    ('SCR-09', '/tin-tuc/:newsId', 'Chi tiết tin', 'news', 'public', 'TASK-NEWS-01'),
    ('SCR-10', '/san-yeu-cau', 'Sàn yêu cầu', 'rfq', 'public', 'TASK-RFQ-06'),
    ('SCR-11', '/san-yeu-cau/:requestId', 'Chi tiết yêu cầu', 'rfq', 'public', 'TASK-RFQ-06'),
    ('SCR-12', '/dang-nhap', 'Đăng nhập', 'auth', 'public', 'TASK-AUTH-03'),
    ('SCR-13', '/dang-ky', 'Đăng ký Buyer', 'auth', 'public', 'TASK-AUTH-03'),
    ('SCR-14', '/dang-ky/nghe-nhan', 'Đăng ký Artisan', 'adm', 'public', 'TASK-ADM-02'),
    ('SCR-16', '/tai-khoan', 'Hồ sơ cá nhân', 'auth', 'auth', 'TASK-AUTH-04'),
    ('SCR-17', '/thong-bao', 'Thông báo', 'ntf', 'auth', 'TASK-NTF-02'),
    ('SCR-19', '/xuong/ho-so', 'Trạng thái hồ sơ', 'adm', 'ARTISAN_UNAPPROVED', 'TASK-ADM-02'),
    ('SCR-20', '/xuong', 'Bảng làm việc Artisan', 'rfq', 'ARTISAN', 'TASK-RFQ-06'),
    ('SCR-21', '/xuong/showroom', 'Quản lý showroom', 'show', 'ARTISAN', 'TASK-SHOW-02'),
    ('SCR-22', '/xuong/san-pham', 'Sản phẩm của tôi', 'prod', 'ARTISAN', 'TASK-PROD-02'),
    ('SCR-23', '/xuong/san-pham/moi', 'Form sản phẩm (tạo)', 'prod', 'ARTISAN', 'TASK-PROD-02'),
    ('SCR-23', '/xuong/san-pham/:productId', 'Form sản phẩm (sửa)', 'prod', 'ARTISAN', 'TASK-PROD-02'),
    ('SCR-24', '/xuong/lo', 'Lô của tôi', 'batch', 'ARTISAN', 'TASK-BATCH-02'),
    ('SCR-25', '/xuong/lo/:batchId', 'Chi tiết lô', 'batch', 'ARTISAN', 'TASK-BATCH-02'),
    ('SCR-26', '/xuong/lo/:batchId/moc/moi', 'Form mốc nhật ký (thêm)', 'batch', 'ARTISAN', 'TASK-BATCH-02'),
    ('SCR-26', '/xuong/lo/:batchId/moc/:milestoneId', 'Form mốc nhật ký (sửa)', 'batch', 'ARTISAN', 'TASK-BATCH-02'),
    ('SCR-27', '/xuong/bao-gia', 'Báo giá của tôi', 'bid', 'ARTISAN', 'TASK-BID-02'),
    ('SCR-28', '/san-yeu-cau/:requestId/bao-gia', 'Form báo giá (gửi)', 'bid', 'ARTISAN', 'TASK-BID-02'),
    ('SCR-28', '/xuong/bao-gia/:bidId/sua', 'Form báo giá (sửa, gửi lại)', 'bid', 'ARTISAN', 'TASK-BID-02'),
    ('SCR-29', '/xuong/bao-gia/:bidId', 'Chi tiết báo giá và bàn bạc (Artisan)', 'bid', 'ARTISAN', 'TASK-BID-02'),
    ('SCR-30', '/xuong/phan-viec', 'Phần việc của tôi', 'rfq', 'ARTISAN', 'TASK-RFQ-08'),
    ('SCR-31', '/xuong/phan-viec/:allotmentId', 'Chi tiết phần việc', 'rfq', 'ARTISAN', 'TASK-RFQ-08'),
    ('SCR-32', '/mua-si/yeu-cau', 'Yêu cầu của tôi', 'rfq', 'BUYER', 'TASK-RFQ-06'),
    ('SCR-33', '/mua-si/yeu-cau/moi', 'Form yêu cầu (tạo)', 'rfq', 'BUYER', 'TASK-RFQ-06'),
    ('SCR-33', '/mua-si/yeu-cau/:requestId/sua', 'Form yêu cầu (sửa)', 'rfq', 'BUYER', 'TASK-RFQ-06'),
    ('SCR-34', '/mua-si/yeu-cau/:requestId', 'Quản lý yêu cầu', 'rfq', 'BUYER', 'TASK-RFQ-07'),
    ('SCR-35', '/mua-si/yeu-cau/:requestId/bao-gia/:bidId', 'Chi tiết báo giá và bàn bạc (Buyer)', 'bid', 'BUYER', 'TASK-BID-02'),
    ('SCR-36', '/quan-tri', 'Bảng làm việc Admin', 'adm', 'ADMIN', 'TASK-ADM-03'),
    ('SCR-37', '/quan-tri/ho-so', 'Hàng chờ duyệt', 'adm', 'ADMIN', 'TASK-ADM-03'),
    ('SCR-38', '/quan-tri/ho-so/:profileId', 'Chi tiết hồ sơ', 'adm', 'ADMIN', 'TASK-ADM-03'),
    ('SCR-39', '/quan-tri/tai-khoan', 'Quản lý tài khoản', 'adm', 'ADMIN', 'TASK-ADM-05'),
    ('SCR-40', '/quan-tri/tai-khoan/tao-nghe-nhan', 'Tạo tài khoản Artisan', 'adm', 'ADMIN', 'TASK-ADM-06'),
    ('SCR-41', '/quan-tri/tin-tuc', 'Quản lý tin tức', 'news', 'ADMIN', 'TASK-NEWS-01'),
    ('SCR-42', '/quan-tri/tin-tuc/moi', 'Form tin tức (tạo)', 'news', 'ADMIN', 'TASK-NEWS-01'),
    ('SCR-42', '/quan-tri/tin-tuc/:newsId', 'Form tin tức (sửa)', 'news', 'ADMIN', 'TASK-NEWS-01'),
    ('SCR-43', '/quan-tri/dieu-phoi', 'Bảng điều phối đơn', 'rfq', 'ADMIN', 'TASK-RFQ-10'),
    ('SCR-44', '/quan-tri/dieu-phoi/:requestId', 'Chi tiết yêu cầu (Admin)', 'rfq', 'ADMIN', 'TASK-RFQ-10'),
    ('SCR-45', '/quan-tri/nhat-ky', 'Audit log', 'adm', 'ADMIN', 'TASK-ADM-07'),
]
GUARD = {'public': 'Mọi người', 'auth': 'Đã đăng nhập', 'BUYER': 'Buyer', 'ARTISAN': 'Artisan Đã duyệt',
         'ARTISAN_UNAPPROVED': 'Artisan (mọi trạng thái hồ sơ)', 'ADMIN': 'Admin'}


def element(mod, scr, title, guard, task):
    page = f'<PlaceholderPage scr="{scr}" title="{title}" owner="{OWN[mod]}" task="{task}" />'
    if guard == 'public':
        return page
    if guard == 'auth':
        return f'<RequireRole>{page}</RequireRole>'
    if guard == 'ARTISAN_UNAPPROVED':
        return f"<RequireRole roles={{['ARTISAN']}} allowUnapproved>{page}</RequireRole>"
    return f"<RequireRole roles={{['{guard}']}}>{page}</RequireRole>"


def main():
    by = collections.OrderedDict()
    for r in R:
        by.setdefault(r[3], []).append(r)
    for mod, rows in by.items():
        lines = [
            f'// Route của feature {mod.upper()} (phụ trách: {OWN[mod]}). Đường dẫn chốt ở docs/05-ui-spec.md §1.',
            '// Thay PlaceholderPage bằng trang thật và tải lười, vd.',
            "//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }",
            "import type { RouteObject } from 'react-router-dom';",
        ]
        if any(r[4] != 'public' for r in rows):
            lines.append("import { RequireRole } from '../../shared/auth/RequireRole';")
        lines += ["import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';", '',
                  f'export const {mod}Routes: RouteObject[] = [']
        for scr, path, title, _, guard, task in rows:
            lines.append(f"  {{ path: '{path}', element: {element(mod, scr, title, guard, task)} }},")
        lines += ['];', '']
        d = root / f'apps/web/src/features/{mod}'
        d.mkdir(parents=True, exist_ok=True)
        (d / 'routes.tsx').write_text('\n'.join(lines), encoding='utf-8', newline='\n')

    print('| SCR | Đường dẫn | Màn hình | Quyền (web) | Feature | Phụ trách | Task |')
    print('|---|---|---|---|---|---|---|')
    for scr, path, title, mod, guard, task in R:
        print(f'| {scr} | `{path}` | {title} | {GUARD[guard]} | `{mod}` | {OWN[mod]} | {task} |')
    print('| SCR-15 | `*` (đường dẫn không khớp) | Trang lỗi "Không tìm thấy" | Mọi người | `shared` | Thắng | TASK-SYS-03 |')


if __name__ == '__main__':
    main()
