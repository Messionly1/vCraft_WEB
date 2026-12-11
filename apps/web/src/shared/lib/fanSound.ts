import { useCallback, useSyncExternalStore } from 'react';

// Âm thanh của trang, tổng hợp bằng Web Audio, không cần tệp âm thanh: tiếng "xoạt" giấy khi mở /
// gập quạt, tiếng chuông ở mỗi điểm của hành trình trên bản đồ. Nhạc nền làng nghề là tệp mp3
// (ambience.ts). Mặc định TẮT; người dùng bật bằng nút ở góc trang, lựa chọn lưu trong localStorage.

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

/** The shared audio context, created on first use (after a user gesture). */
export function audioContext() {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return undefined;
  context ??= new AudioContext();
  void context.resume();
  return context;
}

/** Paper rustle: a short noise burst, band-passed, rising when opening and falling when folding. */
export function playFanSound(kind: 'open' | 'fold') {
  if (!read()) return;
  try {
    const ctx = audioContext();
    if (!ctx) return;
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

/** Pentatonic notes (Hz) for the walk's chimes: each stop rings the next note. */
const CHIME = [523.25, 587.33, 659.25, 783.99, 880];

/** A soft bamboo-and-bell chime, pitched by `step`. */
export function playChime(step = 0) {
  if (!read()) return;
  try {
    const ctx = audioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = CHIME[((step % CHIME.length) + CHIME.length) % CHIME.length]!;
    for (const [ratio, level, decay] of [
      [1, 0.09, 1.6],
      [2.76, 0.03, 0.7],
      [5.4, 0.012, 0.35],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    }
  } catch {
    // Audio is decoration only.
  }
}

interface Burst {
  duration: number;
  type: BiquadFilterType;
  from: number;
  to?: number;
  q: number;
  gain: number;
  /** Crackles per burst: 0 is a smooth hiss, higher sounds like paper fibres catching. */
  flutter?: number;
  delay?: number;
}

/** One filtered noise burst, the building block of the craft sounds below. */
function noiseBurst(ctx: AudioContext, b: Burst) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * b.duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const flutter = b.flutter
      ? 0.4 + 0.6 * Math.abs(Math.sin(t * Math.PI * b.flutter + Math.random() * 0.6))
      : 1;
    // Fast attack, smooth tail.
    data[i] = (Math.random() * 2 - 1) * flutter * Math.min(1, t * 40) * (1 - t) ** 1.6;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = b.type;
  filter.Q.value = b.q;
  const start = ctx.currentTime + (b.delay ?? 0);
  filter.frequency.setValueAtTime(b.from, start);
  if (b.to) filter.frequency.exponentialRampToValueAtTime(b.to, start + b.duration);
  const gain = ctx.createGain();
  gain.gain.value = b.gain;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** A hollow knock: a sine that drops in pitch fast, like a bamboo rib tapped or split. */
function knock(ctx: AudioContext, freq: number, level: number, delay = 0, decay = 0.12) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + decay);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + decay + 0.03);
}

export type CraftSound = 'tre' | 'giay' | 'chot' | 'mau';

/**
 * Sound of one layer of the fan, played when the visitor picks it:
 * tre = bamboo split and tapped, giay = paper smoothed onto the ribs, chot = the rivet clicking home,
 * mau = a brush stroke.
 */
export function playCraftSound(kind: CraftSound) {
  if (!read()) return;
  try {
    const ctx = audioContext();
    if (!ctx) return;
    if (kind === 'tre') {
      // "Tách": the crack of the split, then two knocks of the rib on the bench.
      noiseBurst(ctx, { duration: 0.05, type: 'highpass', from: 2500, q: 0.7, gain: 0.35 });
      knock(ctx, 820, 0.22, 0.01);
      knock(ctx, 640, 0.12, 0.16, 0.1);
    } else if (kind === 'giay') {
      noiseBurst(ctx, {
        duration: 0.55,
        type: 'bandpass',
        from: 1800,
        to: 3200,
        q: 0.8,
        gain: 0.2,
        flutter: 18,
      });
    } else if (kind === 'chot') {
      knock(ctx, 1900, 0.12, 0, 0.06);
      noiseBurst(ctx, { duration: 0.03, type: 'highpass', from: 4000, q: 1, gain: 0.25 });
      knock(ctx, 1500, 0.08, 0.07, 0.05);
    } else {
      noiseBurst(ctx, { duration: 0.32, type: 'lowpass', from: 700, to: 1600, q: 0.5, gain: 0.3 });
    }
  } catch {
    // Audio is decoration only.
  }
}

let lastGust = 0;

/** A breath of wind, louder with `strength` 0…1; at most a few per second. */
export function playWindGust(strength: number) {
  if (!read()) return;
  const now = Date.now();
  if (now - lastGust < 260) return;
  lastGust = now;
  try {
    const ctx = audioContext();
    if (!ctx) return;
    const s = Math.min(1, Math.max(0, strength));
    noiseBurst(ctx, {
      duration: 0.45 + s * 0.4,
      type: 'bandpass',
      from: 380 + s * 300,
      to: 900 + s * 900,
      q: 0.6,
      gain: 0.06 + s * 0.16,
    });
    // Loose paper fibres rustling in the gust.
    if (s > 0.4)
      noiseBurst(ctx, {
        duration: 0.3,
        type: 'bandpass',
        from: 3000,
        q: 1.2,
        gain: 0.06 * s,
        flutter: 22,
        delay: 0.08,
      });
  } catch {
    // Audio is decoration only.
  }
}
