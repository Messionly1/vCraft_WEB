import { describe, expect, it } from 'vitest';
import { pageTone } from './pageTone';

describe('pageTone', () => {
  it('gives each public area its own tone', () => {
    expect(pageTone('/')).toBe('home');
    expect(pageTone('/showroom/quat-ba-thuan')).toBe('bamboo');
    expect(pageTone('/san-pham')).toBe('son');
    expect(pageTone('/ban-do')).toBe('jade');
    expect(pageTone('/san-yeu-cau/abc/bao-gia')).toBe('indigo');
    expect(pageTone('/mua-si/yeu-cau/moi')).toBe('indigo');
    expect(pageTone('/tin-tuc/1')).toBe('sepia');
    expect(pageTone('/lo/CS-ETCJM-DZMT5')).toBe('leaf');
  });

  it('keeps workspaces and lookalike paths quiet', () => {
    expect(pageTone('/xuong/san-pham')).toBe('quiet');
    expect(pageTone('/quan-tri')).toBe('quiet');
    expect(pageTone('/dang-nhap')).toBe('quiet');
    expect(pageTone('/lop-hoc')).toBe('quiet');
  });
});
