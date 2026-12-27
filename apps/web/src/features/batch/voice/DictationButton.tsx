import { useEffect, useRef, useState } from 'react';
import { appendDictation, dictationError } from './dictation';
import './voice.css';

// Minimal Web Speech API types: TypeScript's DOM lib does not ship them.
interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * "Kể cho máy ghi": a microphone button beside the milestone description (SCR-26). Artisans with
 * dye on their hands can say what they did; each finished phrase is appended to the field.
 * Hidden when the browser has no speech recognition (Firefox), so nothing breaks there.
 */
export function DictationButton({
  value,
  onChange,
  max = 1000,
  fieldId,
}: {
  value: string;
  onChange: (next: string) => void;
  max?: number;
  /** id of the textarea, so the button can name what it fills. */
  fieldId?: string;
}) {
  const [supported] = useState(() => recognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [message, setMessage] = useState('');
  const recognition = useRef<Recognition | null>(null);
  // The latest text, read inside recognition callbacks without restarting them.
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  useEffect(() => () => recognition.current?.abort(), []);

  if (!supported) return null;

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'vi-VN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]!;
        const text = result[0].transcript;
        if (result.isFinal) {
          const next = appendDictation(latest.current.value, text, max);
          latest.current.value = next;
          latest.current.onChange(next);
        } else {
          pending += text;
        }
      }
      setInterim(pending.trim());
    };
    rec.onerror = (event) => setMessage(dictationError(event.error));
    rec.onend = () => {
      setListening(false);
      setInterim('');
      recognition.current = null;
    };
    recognition.current = rec;
    setMessage('');
    try {
      rec.start();
      setListening(true);
    } catch {
      setMessage(dictationError(''));
    }
  }

  function stop() {
    recognition.current?.stop();
  }

  return (
    <div className="vc-voice">
      <button
        type="button"
        className={listening ? 'vc-voice-mic is-on' : 'vc-voice-mic'}
        onClick={listening ? stop : start}
        aria-pressed={listening}
        aria-controls={fieldId}
        disabled={!listening && value.length >= max}
      >
        <span className="vc-voice-icon" aria-hidden="true">
          <span className="vc-voice-ring" />
          <span className="vc-voice-ring" />
          <svg viewBox="0 0 24 24" width="20" height="20">
            <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
            <path
              d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span>{listening ? 'Đang nghe… bấm để dừng' : 'Kể cho máy ghi'}</span>
      </button>
      {listening ? (
        <p className="vc-voice-live" aria-hidden="true">
          {interim || 'Cứ nói tự nhiên. Nói "dấu chấm", "dấu phẩy", "xuống dòng" để ngắt câu.'}
        </p>
      ) : (
        <p className="vc-voice-note">
          {message ||
            'Nói tiếng Việt, chữ hiện vào ô Mô tả. Trình duyệt gửi giọng nói tới dịch vụ nhận dạng của nó, vCraft không lưu âm thanh.'}
        </p>
      )}
      <span className="sr-only" role="status">
        {listening ? 'Đang nghe' : message}
      </span>
    </div>
  );
}
