// Nhạc nền làng nghề (không lời), phát lặp ở âm lượng nhỏ. Chỉ chạy khi người dùng đã bật âm thanh
// và đã chạm / bấm vào trang (trình duyệt chặn tự phát âm thanh). Tệp: public/audio/village-music.mp3,
// nguồn và sự đồng ý ghi ở public/audio/CREDITS.md.
//
// Âm lượng đi qua một GainNode của Web Audio: iOS bỏ qua HTMLMediaElement.volume, nên chỉnh volume
// trực tiếp thì iPhone phát to hết cỡ và không tăng / giảm âm dần được. Không có Web Audio thì quay về
// chỉnh volume của thẻ audio.
import { audioContext } from './fanSound';

const SRC = '/audio/village-music.mp3';
const VOLUME = 0.35;
const FADE_IN_S = 2.5;
const FADE_OUT_S = 0.8;
const RESUME_FADE_S = 1;

let audio: HTMLAudioElement | undefined;
let gain: GainNode | undefined;
/** The user wants music (setting on and started); cleared only by stopAmbience. */
let wanted = false;
/** Bumped by every start / stop, so a play() that settles late knows it is stale. */
let attempt = 0;
let pending: Promise<boolean> | undefined;
let pauseTimer: number | undefined;
let fadeTimer: number | undefined;
let visibilityBound = false;

function element(): HTMLAudioElement {
  if (audio) return audio;
  const el = Object.assign(new Audio(SRC), { loop: true, preload: 'auto' });
  audio = el;
  const ctx = audioContext();
  if (ctx) {
    try {
      const source = ctx.createMediaElementSource(el);
      gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
    } catch {
      gain = undefined;
    }
  }
  return el;
}

/** Current level, 0…1. */
function level(): number {
  return gain ? gain.gain.value : (audio?.volume ?? 0);
}

function setLevel(value: number) {
  window.clearInterval(fadeTimer);
  if (gain) {
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(value, now);
  } else if (audio) {
    audio.volume = value;
  }
}

function fadeTo(target: number, seconds: number) {
  window.clearInterval(fadeTimer);
  if (gain) {
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(target, now + Math.max(0.05, seconds));
    return;
  }
  const el = audio;
  if (!el) return;
  const start = el.volume;
  const began = performance.now();
  const ms = Math.max(50, seconds * 1000);
  fadeTimer = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - began) / ms);
    el.volume = start + (target - start) * k;
    if (k >= 1) window.clearInterval(fadeTimer);
  }, 50);
}

function onVisibility() {
  const el = audio;
  if (!el || !wanted) return;
  if (document.hidden) {
    el.pause();
    return;
  }
  // Also covers a load that the tab switch interrupted (play() rejected with AbortError).
  setLevel(0);
  void el.play().then(
    () => {
      if (wanted) fadeTo(VOLUME, RESUME_FADE_S);
      else el.pause();
    },
    () => {},
  );
}

/**
 * Start the background music. Resolves true once it is playing, false when the browser blocked it
 * (no user gesture yet) or audio is unavailable; the caller then retries on the next gesture.
 * Call it from inside a click / key handler so the audio context can resume.
 */
export function startAmbience(): Promise<boolean> {
  if (typeof Audio === 'undefined') return Promise.resolve(false);
  try {
    const el = element();
    audioContext(); // resume the context inside this gesture
    if (!visibilityBound) {
      document.addEventListener('visibilitychange', onVisibility);
      visibilityBound = true;
    }
    wanted = true;
    window.clearTimeout(pauseTimer);
    if (pending) return pending;
    if (!el.paused) {
      // Turned back on during the fade-out: rise again from where it is.
      fadeTo(VOLUME, FADE_IN_S * (1 - level() / VOLUME));
      return Promise.resolve(true);
    }
    const mine = ++attempt;
    setLevel(0);
    const play = el.play().then(
      () => {
        if (pending === play) pending = undefined;
        // Turned off (or restarted) while the file was still loading.
        if (!wanted) {
          el.pause();
          return false;
        }
        if (mine === attempt) fadeTo(VOLUME, FADE_IN_S);
        return true;
      },
      () => {
        if (pending === play) pending = undefined;
        // NotAllowedError: no gesture yet. AbortError: pause() from a tab switch interrupted the
        // load; `wanted` stays set, so the tab coming back starts it again.
        return false;
      },
    );
    pending = play;
    return play;
  } catch {
    return Promise.resolve(false);
  }
}

/** Fade the music out and pause it. */
export function stopAmbience() {
  wanted = false;
  attempt += 1;
  pending = undefined;
  const el = audio;
  if (!el || el.paused) return;
  fadeTo(0, FADE_OUT_S);
  window.clearTimeout(pauseTimer);
  pauseTimer = window.setTimeout(
    () => {
      if (!wanted) el.pause();
    },
    FADE_OUT_S * 1000 + 50,
  );
}
