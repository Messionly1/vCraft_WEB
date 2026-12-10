import { describe, expect, it } from 'vitest';
import { DRAFT_MAX_AGE_MS, parseDraft } from './designDraft';

const now = Date.UTC(2026, 11, 10, 7);
const stored = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    summary: 'Mẫu quạt thiết kế trên vCraft: quạt xếp nếp nan tre.',
    image: 'data:image/jpeg;base64,/9j/AAAA',
    savedAt: now - 60_000,
    ...overrides,
  });

describe('parseDraft', () => {
  it('accepts a fresh draft from the fan studio', () => {
    expect(parseDraft(stored(), now)).toEqual({
      summary: 'Mẫu quạt thiết kế trên vCraft: quạt xếp nếp nan tre.',
      image: 'data:image/jpeg;base64,/9j/AAAA',
    });
  });

  it('drops a stale or future-dated draft', () => {
    expect(parseDraft(stored({ savedAt: now - DRAFT_MAX_AGE_MS - 1 }), now)).toBeNull();
    expect(parseDraft(stored({ savedAt: now + 60_000 }), now)).toBeNull();
    // Drafts saved before savedAt existed are not trusted either.
    expect(parseDraft(stored({ savedAt: undefined }), now)).toBeNull();
  });

  it('drops an empty or oversized summary', () => {
    expect(parseDraft(stored({ summary: '   ' }), now)).toBeNull();
    expect(parseDraft(stored({ summary: 'x'.repeat(5001) }), now)).toBeNull();
  });

  it('only takes a base64 JPEG / PNG / WebP data URL', () => {
    expect(parseDraft(stored({ image: 'data:image/svg+xml;base64,PHN2Zz4=' }), now)).toBeNull();
    expect(parseDraft(stored({ image: 'https://example.com/a.jpg' }), now)).toBeNull();
    expect(
      parseDraft(stored({ image: `data:image/png;base64,${'A'.repeat(3_000_001)}` }), now),
    ).toBeNull();
  });

  it('ignores missing or broken JSON', () => {
    expect(parseDraft(null, now)).toBeNull();
    expect(parseDraft('{not json', now)).toBeNull();
  });
});
