import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AppError, HTTP_BY_CODE, WEB_ONLY_CODES, defineErrors, httpStatusOf } from './errors';
import { sysErrors } from './sys.errors';

const modulesDir = path.resolve(__dirname, '../../modules');

async function allCatalogCodes(): Promise<string[]> {
  const codes = Object.keys(sysErrors.messages);
  for (const mod of readdirSync(modulesDir)) {
    if (mod.startsWith('_')) continue;
    const file = path.join(modulesDir, mod, `${mod}.errors.ts`);
    try {
      const m = (await import(file)) as Record<string, { messages: Record<string, string> }>;
      for (const v of Object.values(m)) codes.push(...Object.keys(v.messages));
    } catch {
      /* module không có mã lỗi riêng (home) */
    }
  }
  return codes;
}

describe('shared/http/errors', () => {
  it('mọi mã lỗi hiệu lực của SRS (115) có trong danh mục, và mỗi mã có mã HTTP (design §10.2)', async () => {
    const codes = await allCatalogCodes();
    expect(codes).toHaveLength(115);
    const missing = codes.filter((c) => !HTTP_BY_CODE.has(c) && !WEB_ONLY_CODES.has(c));
    expect(missing).toEqual([]);
  });

  it('bảng HTTP không chứa mã lạ', async () => {
    const codes = new Set(await allCatalogCodes());
    expect([...HTTP_BY_CODE.keys()].filter((c) => !codes.has(c))).toEqual([]);
  });

  it('defineErrors thay tham số và gắn mã HTTP', () => {
    const e = defineErrors({ 'ERR-AUTH-07': 'Thử lại sau {n} phút.' }).create('ERR-AUTH-07', {
      params: { n: 15 },
    });
    expect(e).toBeInstanceOf(AppError);
    expect(e.message).toBe('Thử lại sau 15 phút.');
    expect(e.status).toBe(429);
    expect(httpStatusOf('ERR-UNKNOWN-99')).toBe(500);
  });

  it('defineErrors thay tham số có dấu / khoảng trắng và giữ nguyên ký tự $ trong giá trị', () => {
    const errors = defineErrors({
      'ERR-PROD-09': 'Không thể chuyển từ {trạng thái hiện tại} sang {mới}.',
    });
    const e = errors.create('ERR-PROD-09', {
      params: { 'trạng thái hiện tại': 'Nháp', mới: '$& Ẩn' },
    });
    expect(e.message).toBe('Không thể chuyển từ Nháp sang $& Ẩn.');
    expect(errors.create('ERR-PROD-09', { params: {} }).message).toContain('{trạng thái hiện tại}');
  });

  it('defineErrors không nhân đôi dấu chấm khi giá trị đã kết thúc câu', () => {
    const errors = defineErrors({
      'ERR-AUTH-08': 'Tài khoản đã bị khóa. Lý do: {reason}. Vui lòng liên hệ.',
    });
    expect(
      errors.create('ERR-AUTH-08', { params: { reason: 'Phản ánh của khách.' } }).message,
    ).toBe('Tài khoản đã bị khóa. Lý do: Phản ánh của khách. Vui lòng liên hệ.');
    expect(errors.create('ERR-AUTH-08', { params: { reason: 'Phản ánh của khách' } }).message).toBe(
      'Tài khoản đã bị khóa. Lý do: Phản ánh của khách. Vui lòng liên hệ.',
    );
  });
});
