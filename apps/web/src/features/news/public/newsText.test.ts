import { describe, expect, it } from 'vitest';
import {
  excerptText,
  issueDate,
  markRead,
  readIds,
  readingTime,
  splitParagraphs,
} from './newsText';

function memoryStorage(initial?: string) {
  const data = new Map<string, string>(
    initial === undefined ? [] : [['vcraft.news.read', initial]],
  );
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe('readingTime', () => {
  it('rounds up at 200 words a minute, at least one minute, four ribs a minute', () => {
    expect(readingTime('')).toEqual({ minutes: 1, ribs: 4 });
    expect(readingTime('một hai ba')).toEqual({ minutes: 1, ribs: 4 });
    expect(readingTime(Array(201).fill('nan').join(' \n'))).toEqual({ minutes: 2, ribs: 8 });
  });
});

describe('splitParagraphs', () => {
  it('splits on blank lines and keeps single breaks inside a paragraph', () => {
    expect(splitParagraphs('Dòng 1\nDòng 2\r\n\r\n  Đoạn 2  \n\n\n')).toEqual([
      'Dòng 1\nDòng 2',
      'Đoạn 2',
    ]);
    expect(splitParagraphs('   ')).toEqual([]);
  });
});

describe('read ids', () => {
  it('remembers read stories once, newest last, capped at 200', () => {
    const storage = memoryStorage(JSON.stringify(Array.from({ length: 200 }, (_, i) => `n${i}`)));
    markRead('n5', storage);
    markRead('fresh', storage);
    const saved = JSON.parse(storage.data.get('vcraft.news.read')!) as string[];
    expect(saved).toHaveLength(200);
    expect(saved.slice(-2)).toEqual(['n5', 'fresh']);
    expect(saved.filter((id) => id === 'n5')).toHaveLength(1);
  });
  it('treats bad JSON, wrong shapes and throwing storage as nothing read', () => {
    expect(readIds(memoryStorage('{oops'))).toEqual(new Set());
    expect(readIds(memoryStorage('[1,"a"]'))).toEqual(new Set(['a']));
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(readIds(broken)).toEqual(new Set());
    expect(() => markRead('a', broken)).not.toThrow();
  });
});

describe('issueDate', () => {
  it('uses the Vietnam calendar day', () => {
    expect(issueDate(new Date('2026-12-10T18:30:00Z'))).toBe('11/12/2026');
  });
});

describe('excerptText', () => {
  it('keeps short or finished excerpts and ends cut ones on a whole word', () => {
    expect(excerptText('Ngắn gọn.')).toBe('Ngắn gọn.');
    const cut = 'a'.repeat(150) + ' quạt gỗ, tr';
    expect(excerptText(cut)).toBe('a'.repeat(150) + ' quạt gỗ…');
  });
});
