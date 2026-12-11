import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Feature CSS is loaded with its lazy route chunk and stays in the document after navigating
// away. Two files that define the same top-level class or @keyframes name therefore override each
// other depending on which page was opened first (the fan wall lost its fans after visiting the
// workshop directory). Page-local names must be unique across files.

const src = fileURLToPath(new URL('../../', import.meta.url));

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

const sheets = Object.fromEntries(
  cssFiles(src).map((file) => [
    '/src/' + relative(src, file).split(sep).join('/'),
    readFileSync(file, 'utf8'),
  ]),
);

/** Pairs loaded together on one page on purpose (the second refines the first). */
const SHARED: string[][] = [
  ['/src/features/map/villageMap.css', '/src/features/map/village/village.css'],
];

function definitions(css: string) {
  const names = new Set<string>();
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, name] of text.matchAll(/@keyframes\s+([\w-]+)/g)) names.add(`@keyframes ${name}`);
  // Selectors that start with a class: ".vc-x {", ".vc-x:hover,", ".vc-x.is-y {" …
  for (const [, name] of text.matchAll(/(?:^|[},]\s*)\.(vc-[\w-]+)(?=[\s{,:.[>~+])/gm))
    names.add(`.${name}`);
  return names;
}

describe('feature CSS', () => {
  it('does not define the same top-level class or keyframes in two files', () => {
    expect(Object.keys(sheets).length).toBeGreaterThan(10);
    const owners = new Map<string, string[]>();
    for (const [file, css] of Object.entries(sheets)) {
      for (const name of definitions(css)) owners.set(name, [...(owners.get(name) ?? []), file]);
    }
    const together = (files: string[]) =>
      SHARED.some((pair) => files.every((file) => pair.includes(file)));
    const clashes = [...owners]
      .filter(([, files]) => files.length > 1 && !together(files))
      .map(([name, files]) => `${name}: ${files.join(', ')}`);
    expect(clashes).toEqual([]);
  });
  it('scopes every feature selector to a vc- class, so a page never styles shared elements', () => {
    const loose: string[] = [];
    for (const [file, css] of Object.entries(sheets)) {
      if (!file.startsWith('/src/features/')) continue;
      const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, selector] of text.matchAll(/([^{};]+)\{/g)) {
        const trimmed = selector!.trim();
        if (trimmed.startsWith('@') || /^(from|to|[\d.]+%)(\s*,|$)/.test(trimmed)) continue;
        for (const part of trimmed.split(',')) {
          const one = part.trim();
          // View-transition pseudo-elements are scoped by their vc- view-transition-class.
          if (one && !/\.vc-|\(\*\.vc-/.test(one)) loose.push(`${file}: ${one}`);
        }
      }
    }
    expect(loose).toEqual([]);
  });
});
