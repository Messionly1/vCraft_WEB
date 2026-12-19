import { describe, expect, it } from 'vitest';
import { appendDictation, dictationError, spokenToText } from './dictation';

describe('spokenToText', () => {
  it('capitalises sentence starts inside one utterance', () => {
    expect(appendDictation('', 'hôm nay chuốt nan dấu chấm đem phơi nắng')).toBe(
      'Hôm nay chuốt nan. Đem phơi nắng',
    );
    expect(appendDictation('', 'hôm nay chuốt nan xuống dòng đem phơi nắng')).toBe(
      'Hôm nay chuốt nan\nĐem phơi nắng',
    );
    expect(appendDictation('', 'hôm nay chuốt nan dấu chấm hỏi đem phơi')).toBe(
      'Hôm nay chuốt nan? Đem phơi',
    );
  });

  it('turns spoken punctuation into marks', () => {
    expect(spokenToText('chuốt nan dấu phẩy phơi nắng dấu chấm')).toBe('chuốt nan, phơi nắng.');
    expect(spokenToText('xong chưa dấu chấm hỏi')).toBe('xong chưa?');
    expect(spokenToText('lớp một xuống dòng lớp hai')).toBe('lớp một\nLớp hai');
  });

  it('keeps ordinary words that contain the same syllables', () => {
    expect(spokenToText('chấm màu son lên giấy')).toBe('chấm màu son lên giấy');
  });
});

describe('appendDictation', () => {
  it('capitalises the start and joins with a space', () => {
    const first = appendDictation('', 'hôm nay chuốt ba trăm nan dấu chấm');
    expect(first).toBe('Hôm nay chuốt ba trăm nan.');
    expect(appendDictation(first, 'đem phơi')).toBe('Hôm nay chuốt ba trăm nan. Đem phơi');
    expect(appendDictation('Nan đã khô', 'chờ dán giấy')).toBe('Nan đã khô chờ dán giấy');
  });

  it('does not put a space before punctuation', () => {
    expect(appendDictation('Nan đã khô', 'dấu phẩy chờ dán giấy')).toBe('Nan đã khô, chờ dán giấy');
  });

  it('respects the field limit', () => {
    expect(appendDictation('a'.repeat(995), 'mười chữ nữa')).toHaveLength(1000);
  });

  it('ignores empty phrases', () => {
    expect(appendDictation('Giữ nguyên', '   ')).toBe('Giữ nguyên');
  });
});

describe('dictationError', () => {
  it('explains a blocked microphone and stays silent on abort', () => {
    expect(dictationError('not-allowed')).toMatch(/micro/);
    expect(dictationError('aborted')).toBe('');
  });
});
