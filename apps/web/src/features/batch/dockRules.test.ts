import { describe, expect, it } from 'vitest';
import { batchInPath, showWorkshopDock } from './dockRules';

const artisan = { role: 'ARTISAN', artisanProfileStatus: 'APPROVED' } as const;

describe('workshop dock', () => {
  it('shows only in the workshop, for an approved artisan', () => {
    expect(showWorkshopDock('/xuong', artisan)).toBe(true);
    expect(showWorkshopDock('/xuong/lo/abc', artisan)).toBe(true);
    expect(showWorkshopDock('/xuongx', artisan)).toBe(false);
    expect(showWorkshopDock('/san-pham', artisan)).toBe(false);
    expect(showWorkshopDock('/xuong', { role: 'ARTISAN', artisanProfileStatus: 'PENDING' })).toBe(
      false,
    );
    expect(showWorkshopDock('/xuong', { role: 'BUYER' } as never)).toBe(false);
    expect(showWorkshopDock('/xuong/lo/abc/moc/moi', artisan)).toBe(false);
    expect(showWorkshopDock('/xuong/ho-so', artisan)).toBe(false);
  });

  it('knows the batch of a batch page', () => {
    expect(batchInPath('/xuong/lo/abc')).toBe('abc');
    expect(batchInPath('/xuong/lo')).toBeUndefined();
    expect(batchInPath('/xuong/lo/abc/moc/moi')).toBeUndefined();
  });
});
