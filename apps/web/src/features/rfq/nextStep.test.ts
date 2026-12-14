import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { nextStep } from './nextStep';

const base: Schemas['MyQuoteRequestItem'] = {
  id: 'r1',
  title: 'Quạt giấy in logo',
  status: 'BIDDING',
  bidCount: 3,
  bidDeadline: '2026-12-20',
  updatedAt: '2026-12-14T03:00:00Z',
};

describe('nextStep', () => {
  it('sends a draft back to the editor', () => {
    expect(nextStep({ ...base, status: 'DRAFT', bidCount: 0 }, '2026-12-14')).toMatchObject({
      tone: 'act',
      cta: { to: '/mua-si/yeu-cau/r1/sua' },
    });
  });

  it('lets the buyer accept before the bid deadline', () => {
    const step = nextStep(base, '2026-12-14');
    expect(step.tone).toBe('act');
    expect(step.text).toContain('3 báo giá');
    expect(step.cta?.to).toBe('/mua-si/yeu-cau/r1');
  });

  it('warns with the last day once the bid deadline has passed', () => {
    const step = nextStep(base, '2026-12-21');
    expect(step.tone).toBe('urgent');
    expect(step.text).toContain('27/12/2026');
  });

  it('still counts the deadline day itself as open', () => {
    expect(nextStep(base, '2026-12-20').tone).toBe('act');
  });

  it('only waits while the request is out to workshops', () => {
    const step = nextStep({ ...base, status: 'SENT', bidCount: 0 }, '2026-12-14');
    expect(step.tone).toBe('wait');
    expect(step.cta).toBeUndefined();
    expect(step.text).toContain('20/12/2026');
  });

  it('offers a new request after expiry', () => {
    expect(nextStep({ ...base, status: 'EXPIRED' }, '2026-12-30').cta?.to).toBe(
      '/mua-si/yeu-cau/moi',
    );
  });
});
