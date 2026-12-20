import { describe, expect, it } from 'vitest';
import { workspaceTheme } from './workspaceTheme';

describe('workspaceTheme', () => {
  it('picks the strip of each work area', () => {
    expect(workspaceTheme('/xuong/lo/abc', 'ARTISAN')).toBe('xuong');
    expect(workspaceTheme('/mua-si/yeu-cau/moi', 'BUYER')).toBe('muasi');
    expect(workspaceTheme('/quan-tri', 'ADMIN')).toBe('dinh');
  });

  it('follows the role on shared account pages', () => {
    expect(workspaceTheme('/tai-khoan', 'BUYER')).toBe('muasi');
    expect(workspaceTheme('/thong-bao', 'ARTISAN')).toBe('xuong');
    expect(workspaceTheme('/thong-bao', 'ADMIN')).toBe('dinh');
    expect(workspaceTheme('/tai-khoan', undefined)).toBeUndefined();
  });

  it('leaves public pages to their own heroes', () => {
    expect(workspaceTheme('/', 'BUYER')).toBeUndefined();
    expect(workspaceTheme('/san-pham', 'ADMIN')).toBeUndefined();
    expect(workspaceTheme('/xuong-moi', 'ARTISAN')).toBeUndefined();
  });
});
