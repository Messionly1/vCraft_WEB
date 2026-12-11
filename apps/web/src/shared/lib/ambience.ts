// Nhạc nền làng nghề (không lời), phát lặp ở âm lượng nhỏ. Chỉ chạy khi người dùng đã bật âm thanh
// và đã chạm / bấm vào trang (trình duyệt chặn tự phát âm thanh). Tệp: public/audio/village-music.mp3,
// dùng với sự đồng ý của tác giả trang "Kẽ Chằm Kể Chuyện".

const SRC = '/audio/village-music.mp3';
const VOLUME = 0.35;
const FADE_IN_MS = 2500;
const FADE_OUT_MS = 800;

let audio: HTMLAudioElement | undefined;
let playing = false;
let fadeTimer: number | undefined;
let visibilityBound = false;

function fadeTo(el: HTMLAudioElement, target: number, ms: number, done?: () => void) {
  window.clearInterval(fadeTimer);
  const start = el.volume;
  const began = performance.now();
  fadeTimer = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - began) / ms);
    el.volume = start + (target - start) * k;
    if (k >= 1) {
      window.clearInterval(fadeTimer);
      done?.();
    }
  }, 50);
}

function onVisibility() {
  if (!audio || !playing) return;
  if (document.hidden) audio.pause();
  else void audio.play().catch(() => {});
}

/** Start the background music (no-op if already playing or audio is unavailable). */
export function startAmbience() {
  if (playing || typeof Audio === 'undefined') return;
  try {
    audio ??= Object.assign(new Audio(SRC), { loop: true, preload: 'auto' });
    if (!visibilityBound) {
      document.addEventListener('visibilitychange', onVisibility);
      visibilityBound = true;
    }
    playing = true;
    const el = audio;
    el.volume = 0;
    void el
      .play()
      .then(() => fadeTo(el, VOLUME, FADE_IN_MS))
      .catch(() => {
        // Blocked by the browser until a gesture; SoundToggle retries on the next tap.
        playing = false;
      });
  } catch {
    // Audio is decoration only.
  }
}

/** Fade the music out and pause it. */
export function stopAmbience() {
  const el = audio;
  if (!el || !playing) return;
  playing = false;
  fadeTo(el, 0, FADE_OUT_MS, () => {
    if (!playing) el.pause();
  });
}
