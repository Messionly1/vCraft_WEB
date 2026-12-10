import { useSyncExternalStore } from 'react';
import type { Schemas } from '../api/client';

// "Sổ mẫu": the buyer's sample book. vCraft sells wholesale only (BRULE-10), so there is no cart:
// the buyer collects up to 6 fans here, compares them and turns the book into one quote request
// (FR-RFQ-01: the first sample is the reference product, the others go into the description).
// Kept in localStorage on this device only; nothing is sent to the server until the buyer posts.

export interface Sample {
  id: string;
  name: string;
  showroom: string;
  price: number | null;
  category: string | null;
  image: Schemas['ImageRef'] | null;
}

export const BOOK_MAX = 6;
const KEY = 'vcraft:so-mau';
const UUID = /^[0-9a-f-]{36}$/i;

function isSample(value: unknown): value is Sample {
  const s = value as Partial<Sample> | null;
  return (
    !!s &&
    typeof s.id === 'string' &&
    UUID.test(s.id) &&
    typeof s.name === 'string' &&
    s.name.length > 0 &&
    s.name.length <= 200 &&
    typeof s.showroom === 'string' &&
    (s.price === null || (typeof s.price === 'number' && Number.isFinite(s.price))) &&
    (s.category === null || typeof s.category === 'string') &&
    (s.image === null || (typeof s.image === 'object' && typeof s.image?.urls?.thumb === 'string'))
  );
}

/** Pure: parse what localStorage holds, dropping anything malformed or duplicated. */
export function parseBook(raw: string | null): Sample[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    return value
      .filter(isSample)
      .filter((s) => !seen.has(s.id) && !!seen.add(s.id))
      .slice(0, BOOK_MAX);
  } catch {
    return [];
  }
}

export type AddResult = 'added' | 'present' | 'full';

/** Pure: add a sample at the end of the book. */
export function addTo(book: Sample[], sample: Sample): { book: Sample[]; result: AddResult } {
  if (book.some((s) => s.id === sample.id)) return { book, result: 'present' };
  if (book.length >= BOOK_MAX) return { book, result: 'full' };
  return { book: [...book, sample], result: 'added' };
}

export function sampleFromCard(product: Schemas['ProductCard']): Sample {
  return {
    id: product.id,
    name: product.name,
    showroom: product.showroom.name,
    price: product.referencePrice ?? null,
    category: product.category?.name ?? null,
    image: product.thumbnail ?? null,
  };
}

export function sampleFromProduct(product: Schemas['ProductPublic']): Sample {
  return {
    id: product.id,
    name: product.name,
    showroom: product.showroom.name,
    price: product.referencePrice ?? null,
    category: product.category?.name ?? null,
    image: product.images[0] ?? null,
  };
}

const vnd = (value: number) => `${value.toLocaleString('vi-VN')} ₫`;

/** RFQ description built from the book (≤ 5.000 characters, FR-RFQ-01). */
export function bookSummary(book: Sample[], origin: string) {
  const lines = book.map((s, i) =>
    [
      `${i + 1}. ${s.name}`,
      s.showroom,
      s.price !== null ? `giá tham khảo ${vnd(s.price)}` : null,
      `${origin}/san-pham/${s.id}`,
    ]
      .filter(Boolean)
      .join(' · '),
  );
  const text = [
    `Đặt sỉ theo sổ mẫu (${book.length} mẫu):`,
    ...lines,
    '',
    'Số lượng từng mẫu, quy cách in / đóng gói: …',
  ].join('\n');
  return text.slice(0, 5000);
}

// --- store ---------------------------------------------------------------------------------

const listeners = new Set<() => void>();
let snapshot: Sample[] | null = null;

function read(): Sample[] {
  if (snapshot) return snapshot;
  try {
    snapshot = parseBook(localStorage.getItem(KEY));
  } catch {
    snapshot = [];
  }
  return snapshot;
}

function write(book: Sample[]) {
  snapshot = book;
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    // Private mode / full storage: the book still works for this page view.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the book.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    snapshot = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

const EMPTY: Sample[] = [];

export function useSampleBook() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const sampleBook = {
  add(sample: Sample): AddResult {
    const { book, result } = addTo(read(), sample);
    if (result === 'added') write(book);
    return result;
  },
  remove(id: string) {
    write(read().filter((s) => s.id !== id));
  },
  clear() {
    write([]);
  },
  has(id: string) {
    return read().some((s) => s.id === id);
  },
  all: read,
};
