import { describe, expect, it } from 'vitest';
import { guideKey, guideSteps } from './guideContent';

describe('role guide', () => {
  it('only offers allowed pages before account gates clear', () => {
    expect(guideSteps({ role: 'ADMIN', mustChangePassword: true }).map((step) => step.to)).toEqual([
      '/tai-khoan',
    ]);
    expect(
      guideSteps({
        role: 'ARTISAN',
        mustChangePassword: false,
        artisanProfileStatus: 'PENDING',
      }).map((step) => step.to),
    ).toEqual(['/xuong/ho-so']);
  });

  it('keeps completion separate by role and gate', () => {
    expect(guideKey(null)).toBe('guest');
    expect(guideKey({ role: 'BUYER', mustChangePassword: false })).toBe('buyer');
    expect(guideKey({ role: 'ARTISAN', mustChangePassword: true })).toBe('change-password');
  });
});
