import { useCallback, useSyncExternalStore } from 'react';

// Tiếng "xoạt" giấy khi mở / gập quạt, tổng hợp bằng Web Audio (tiếng ồn qua bộ lọc), không cần tệp
// âm thanh. Mặc định TẮT; người dùng bật bằng nút trên trang chủ, lựa chọn lưu trong localStorage.

const KEY = 'vcraft:sound';
const listeners = new Set<() => void>();
let context: AudioContext | undefined;

function read() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function soundEnabled() {
  return read();
}

export function setSoundEnabled(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode: the toggle just does not persist.
  }
  listeners.forEach((listener) => listener());
}

/** The sound setting as React state, shared by every component that shows the toggle. */
export function useSoundSetting() {
  const on = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => false,
  );
  const toggle = useCallback(() => setSoundEnabled(!read()), []);
  return [on, toggle] as const;
}

/** Paper rustle: a short noise burst, band-passed, rising when opening and falling when folding. */
export function playFanSound(kind: 'open' | 'fold') {
  if (!read() || typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    context ??= new AudioContext();
    const ctx = context;
    void ctx.resume();
    const duration = kind === 'open' ? 0.34 : 0.22;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Rough envelope with small "crackles", like paper folds catching one after another.
      const flutter = 0.55 + 0.45 * Math.abs(Math.sin(t * Math.PI * (kind === 'open' ? 14 : 9)));
      data[i] = (Math.random() * 2 - 1) * flutter * Math.sin(Math.PI * t) ** 0.6;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    const now = ctx.currentTime;
    const [from, to] = kind === 'open' ? [1600, 3800] : [3400, 1500];
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + duration);
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    // Audio is decoration only.
  }
}
