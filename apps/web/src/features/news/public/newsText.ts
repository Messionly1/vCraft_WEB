// Pure helpers for the magazine-style news pages.

const WORDS_PER_MINUTE = 200;
/** Playful craft unit: an artisan splits about four fan ribs a minute. */
const RIBS_PER_MINUTE = 4;

export function readingTime(text: string): { minutes: number; ribs: number } {
  const words = text.trim().split(/\s+/u).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
  return { minutes, ribs: minutes * RIBS_PER_MINUTE };
}

/** Plain-text content → paragraphs on blank lines; single line breaks stay inside a paragraph. */
export function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

const READ_KEY = 'vcraft.news.read';
const READ_CAP = 200;

type ReadStorage = Pick<Storage, 'getItem'>;

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function readIds(store: ReadStorage | undefined = storage()): Set<string> {
  if (!store) return new Set();
  try {
    const parsed: unknown = JSON.parse(store.getItem(READ_KEY) ?? '[]');
    return new Set(
      Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

export function markRead(
  id: string,
  store: Pick<Storage, 'getItem' | 'setItem'> | undefined = storage(),
): void {
  if (!store) return;
  try {
    const ids = [...readIds(store)].filter((known) => known !== id);
    ids.push(id);
    store.setItem(READ_KEY, JSON.stringify(ids.slice(-READ_CAP)));
  } catch {
    // Private mode / quota: the "Đã đọc" mark is a nicety.
  }
}

/** "10/12/2026" in Vietnam time, for the masthead's issue line. */
export function issueDate(now = new Date()): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now);
}

/** The API cuts excerpts at 160 characters, often mid-word: end them on a word and an ellipsis. */
export function excerptText(excerpt: string, max = 160): string {
  const text = excerpt.trim();
  if (text.length < max - 5 || /[.!?…]$/.test(text)) return text;
  const cut = text.slice(0, text.lastIndexOf(' ')).replace(/[\s,;:–-]+$/u, '');
  return `${cut || text}…`;
}
