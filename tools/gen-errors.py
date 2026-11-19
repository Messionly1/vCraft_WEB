"""Sinh <mod>.errors.ts từ danh mục mã lỗi SRS §10 (nguồn sự thật). Chạy: python -X utf8 tools/gen-errors.py"""
import re, pathlib, collections, json
root = pathlib.Path(__file__).resolve().parent.parent
srs = (root / 'docs/03-SRS.md').read_text(encoding='utf-8')
sec = srs[srs.index('## 10. Danh mục mã lỗi'):srs.index('## 11. Ma trận truy vết')]
PH = {'lý do': 'reason', 'trạng thái': 'status', 'danh sách mục': 'items', 'n': 'n'}
by = collections.OrderedDict()
for m in re.finditer(r'^\| (ERR-([A-Z]+)-\d+) \| (.*?) \| (.*?) \|\s*$', sec, re.M):
    code, mod, cond, msg = m.groups()
    if 'Đã hủy' in cond:
        continue
    msg = re.sub(r'\{([^}]+)\}', lambda x: '{' + PH.get(x.group(1), x.group(1)) + '}', msg.strip())
    by.setdefault(mod, []).append((code, cond.strip(), msg))
def ts(mod, items, header):
    lines = [f'// {header}', '// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.',
             "import { defineErrors } from '" + ('./errors' if mod == 'SYS' else '../../shared/http/errors') + "';", '',
             f'export const {mod.lower()}Errors = defineErrors({{']
    for code, cond, msg in items:
        lines.append(f'  // {cond}')
        lines.append(f"  '{code}': {json.dumps(msg, ensure_ascii=False)},")
    lines += ['});', '']
    return '\n'.join(lines)
out = []
for mod, items in by.items():
    if mod == 'SYS':
        p = root / 'apps/api/src/shared/http/sys.errors.ts'
        hdr = 'Lỗi dùng chung ERR-SYS-01 … 04 (AS-SRS-17).'
    else:
        p = root / f'apps/api/src/modules/{mod.lower()}/{mod.lower()}.errors.ts'
        hdr = f'Thông điệp tiếng Việt của các mã ERR-{mod}-xx.'
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(ts(mod, items, hdr), encoding='utf-8', newline='\n')
    out.append(f'{mod}:{len(items)}')
print(' '.join(out), 'total', sum(len(v) for v in by.values()))
