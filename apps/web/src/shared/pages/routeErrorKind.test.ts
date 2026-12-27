import { describe, expect, it } from 'vitest';
import { routeErrorKind } from './routeErrorKind';

describe('routeErrorKind', () => {
  it('keeps a router 404 as not found', () => {
    expect(routeErrorKind({ status: 404 }, 404, true)).toBe('not-found');
    expect(routeErrorKind({ status: 404 }, 404, false)).toBe('not-found');
  });
  it('treats a lazy route chunk that failed to load as a lost connection', () => {
    for (const message of [
      'Failed to fetch dynamically imported module: http://x/assets/Page-abc.js',
      'Importing a module script failed.',
      'error loading dynamically imported module',
      'Unable to preload CSS for /assets/Page-abc.css',
    ]) {
      expect(routeErrorKind(new TypeError(message), undefined, true)).toBe('offline');
    }
  });
  it('treats any error while the browser is offline as a lost connection', () => {
    expect(routeErrorKind(new Error('boom'), undefined, false)).toBe('offline');
  });
  it('reports other errors as a crash, not as a missing page', () => {
    expect(routeErrorKind(new Error('Cannot read properties of undefined'), undefined, true)).toBe(
      'crash',
    );
    expect(routeErrorKind({ status: 500 }, 500, true)).toBe('crash');
    expect(routeErrorKind(undefined, undefined, true)).toBe('crash');
  });
});
