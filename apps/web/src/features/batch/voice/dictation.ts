// "Kể cho máy ghi": voice dictation for the milestone description (SCR-26, FR-BATCH-03).
// Pure text helpers; the speech engine is the browser's Web Speech API (see DictationButton.tsx).

/** Spoken punctuation, said as words. Only the "dấu …" forms, so ordinary words are kept. */
// JS \b only sees ASCII letters, even with the u flag; phrases ending in accented letters need another boundary.
const SPOKEN: [RegExp, string][] = [
  [/\s*\bdấu chấm hỏi\b\s*/giu, '? '],
  [/\s*\bdấu chấm than\b\s*/giu, '! '],
  [/\s*\bdấu chấm phẩy\b\s*/giu, '; '],
  [/\s*\bdấu chấm\b\s*/giu, '. '],
  [/\s*\bdấu phẩy\b\s*/giu, ', '],
  [/\s*\bdấu hai chấm\b\s*/giu, ': '],
  [/\s*\bxuống dòng\b\s*/giu, '\n'],
];

/** Turn one recognised phrase into text: spoken punctuation becomes marks, spaces are tidied. */
export function spokenToText(phrase: string) {
  let text = ` ${phrase} `;
  for (const [pattern, mark] of SPOKEN) text = text.replace(pattern, mark);
  text = text
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/^ +| +$/g, '');
  return text.replace(
    /([.!?]\s+|\n+)(\p{L})/gu,
    (_, boundary: string, letter: string) => boundary + letter.toLocaleUpperCase('vi'),
  );
}

const SENTENCE_END = /[.!?]\s*$/u;

/** Upper-case the first letter (Vietnamese letters included). */
function capitalise(text: string) {
  return text.replace(
    /^(\s*)(\p{L})/u,
    (_, space: string, letter: string) => space + letter.toLocaleUpperCase('vi'),
  );
}

/**
 * Append a dictated phrase to what is already typed: a space between, a capital letter at the
 * start of a sentence, and never longer than `max` (the field's maxLength).
 */
export function appendDictation(current: string, phrase: string, max = 1000) {
  const chunk = spokenToText(phrase);
  if (!chunk) return current;
  const base = current.replace(/[ \t]+$/, '');
  const startsSentence = base === '' || SENTENCE_END.test(base) || base.endsWith('\n');
  const piece = startsSentence ? capitalise(chunk) : chunk;
  const joiner = base === '' || base.endsWith('\n') || /^[,.;:!?\n]/.test(piece) ? '' : ' ';
  return (base + joiner + piece).slice(0, max);
}

/** Message for a recognition error code (SpeechRecognitionErrorEvent.error). */
export function dictationError(code: string) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang để cho phép.';
    case 'audio-capture':
      return 'Không tìm thấy micro trên máy.';
    case 'network':
      return 'Mất kết nối tới dịch vụ nhận giọng nói. Thử lại, hoặc gõ tay.';
    case 'no-speech':
      return 'Chưa nghe thấy gì. Bấm lại và nói gần micro hơn.';
    case 'aborted':
      return '';
    default:
      return 'Không nhận được giọng nói. Thử lại, hoặc gõ tay.';
  }
}
