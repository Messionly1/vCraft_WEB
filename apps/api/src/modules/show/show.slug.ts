const MAX_SLUG_LENGTH = 60;

function trimEnd(slug: string, length: number): string {
  return slug.slice(0, length).replace(/-+$/, '');
}

export function slugify(name: string): string {
  const normalized = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '');
  return trimEnd(normalized, MAX_SLUG_LENGTH) || 'xuong';
}

export function withSuffix(base: string, n: number): string {
  const suffix = `-${n}`;
  return trimEnd(base, MAX_SLUG_LENGTH - suffix.length) + suffix;
}
