// Pure helpers for the printable wholesale catalogue of a showroom (SCR-03): no DOM, testable in node.

export type CatalogProduct = { id: string; name: string };

/** Featured products first (marked), then the rest of the collection, each product once. */
export function catalogItems<T extends CatalogProduct>(
  featured: readonly T[],
  products: readonly T[],
) {
  const seen = new Set<string>();
  const items: (T & { featured: boolean })[] = [];
  for (const [list, isFeatured] of [
    [featured, true],
    [products, false],
  ] as const) {
    for (const product of list) {
      if (seen.has(product.id)) continue;
      seen.add(product.id);
      items.push({ ...product, featured: isFeatured });
    }
  }
  return items;
}

/** Splits the products into printed pages of `perPage` cards. */
export function catalogPages<T>(items: readonly T[], perPage = 9) {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage));
  return pages;
}

/** The story's first paragraph, cut at a sentence (or word) boundary to fit the cover. */
export function coverLead(story: string, max = 420) {
  const first =
    story
      .trim()
      .split(/\n\s*\n/)[0]
      ?.replace(/\s+/g, ' ') ?? '';
  if (Array.from(first).length <= max) return first;
  const cut = Array.from(first).slice(0, max).join('');
  const sentence = cut.lastIndexOf('. ');
  if (sentence > max * 0.55) return cut.slice(0, sentence + 1);
  const word = cut.lastIndexOf(' ');
  return `${cut.slice(0, word > 0 ? word : cut.length).replace(/[,;:]$/, '')}…`;
}

/** "Còn 12 mẫu khác trên showroom" when the API returned only the first products. */
export function moreProductsNote(total: number, shown: number) {
  const more = total - shown;
  return more > 0 ? `Còn ${more} mẫu khác trên showroom` : '';
}
