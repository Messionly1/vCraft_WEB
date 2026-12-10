// "Hộ chiếu làng nghề" (TASK-MAP-01): mỗi xưởng đi qua trong hành trình đóng một con dấu son.
// Chỉ lưu trên máy (localStorage), không gửi lên máy chủ.
import { useSyncExternalStore } from 'react';

export interface Stamp {
  showroomId: string;
  name: string;
  /** ISO time of the visit. */
  at: string;
}

const KEY = 'vcraft:ho-chieu';
const MAX = 60;

export function parsePassport(raw: string | null): Stamp[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (s): s is Stamp =>
          !!s &&
          typeof s === 'object' &&
          typeof (s as Stamp).showroomId === 'string' &&
          typeof (s as Stamp).name === 'string' &&
          typeof (s as Stamp).at === 'string',
      )
      .slice(0, MAX);
  } catch {
    return [];
  }
}

/** Adds a stamp; a workshop already stamped keeps its first visit. */
export function addStamp(list: readonly Stamp[], stamp: Stamp): Stamp[] {
  if (list.some((s) => s.showroomId === stamp.showroomId)) return [...list];
  return [...list, stamp].slice(-MAX);
}

const PREFIX =
  /^(?:(?:xưởng|hộ|nhà|cơ sở|làng)\s+)?(?:quạt\s+)?(?:nghệ thuật\s+|giấy\s+)?(?:(?:bà|ông|cô|chú|anh|chị)\s+)?/i;

/**
 * The words cut into a seal, as a real one is carved: the last two syllables of the
 * workshop's own name ("Quạt Chàng Sơn – Cô Tuấn" → CÔ / TUẤN), one per line.
 */
export function sealWords(name: string): string[] {
  const own = name.split(/\s[–—-]\s/).pop() ?? name;
  const words = own.trim().replace(PREFIX, '').split(/\s+/).filter(Boolean);
  // Too short once the prefix is gone ("Cô Tuấn"): keep the name as written.
  const picked = (words.length >= 2 ? words : own.trim().split(/\s+/)).slice(-2);
  return picked.map((w) => w.toUpperCase());
}

/** A small stable tilt per workshop, so the seals do not look machine-printed. */
export function sealTilt(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (Math.abs(h) % 15) - 7;
}

// Store with change events, read through useSyncExternalStore.
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: Stamp[] } | undefined;

function read(): Stamp[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Private mode: the passport just is not kept.
  }
  if (!cache || cache.raw !== raw) cache = { raw, list: parsePassport(raw) };
  return cache.list;
}

function write(list: Stamp[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Ignore: decoration only.
  }
  listeners.forEach((fn) => fn());
}

export const passport = {
  read,
  stamp(stamp: Stamp) {
    const list = read();
    if (list.some((s) => s.showroomId === stamp.showroomId)) return false;
    write(addStamp(list, stamp));
    return true;
  },
  clear() {
    write([]);
  },
};

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

const EMPTY: Stamp[] = [];
export function usePassport() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
