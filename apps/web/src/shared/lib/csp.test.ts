// The production CSP (deploy/nginx/site.conf) allows inline scripts only by hash. Editing an inline
// script in index.html without updating its hash would break the page only in production.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Browsers hash an inline script after turning CRLF into LF (a Windows checkout has CRLF).
const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8').replace(
  /\r\n?/g,
  '\n',
);
const site = readFileSync(
  new URL('../../../../../deploy/nginx/site.conf', import.meta.url),
  'utf8',
);
const csp = site.match(/add_header Content-Security-Policy "([^"]+)"/)?.[1] ?? '';
const directive = (name: string) =>
  csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `)) ?? '';

const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
  (match) => match[1]!,
);

describe('production Permissions-Policy', () => {
  // features/batch/voice/DictationButton.tsx uses SpeechRecognition; microphone=() makes start()
  // fail with not-allowed, and only behind nginx, so the dev server never shows it.
  it('keeps the microphone available to our own pages for dictation', () => {
    const policy = site.match(/add_header Permissions-Policy "([^"]+)"/)?.[1] ?? '';
    expect(policy.split(',').map((part) => part.trim())).toContain('microphone=(self)');
  });
});

describe('production Content-Security-Policy', () => {
  it('is set in the nginx site config', () => {
    expect(csp).not.toBe('');
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(directive('object-src')).toBe("object-src 'none'");
  });

  it('never allows arbitrary inline or eval scripts', () => {
    expect(directive('script-src')).not.toMatch(/'unsafe-inline'|'unsafe-eval'/);
  });

  it('lists the hash of every inline script in index.html', () => {
    expect(inlineScripts.length).toBeGreaterThan(0);
    for (const code of inlineScripts) {
      const hash = `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
      expect(
        directive('script-src'),
        `add ${hash} to script-src in deploy/nginx/site.conf`,
      ).toContain(hash);
    }
  });
});
