import { audioContext } from './fanSound';

// Nền âm thanh làng nghề, tổng hợp bằng Web Audio (không có tệp âm thanh, không vướng bản quyền):
// gió lùa qua lá tre, chim ríu rít, tiếng gõ chẻ tre từ xa và chuông gió tre. Rất nhỏ, chỉ chạy khi
// người dùng đã bật âm thanh và đã chạm / bấm vào trang (trình duyệt chặn tự phát âm thanh).

interface Running {
  master: GainNode;
  wind: AudioBufferSourceNode;
  lfo: OscillatorNode;
  timers: number[];
}

let running: Running | undefined;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Brown-ish noise: soft and low, like wind rather than hiss.
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** A small bird: a few quick rising whistles. */
function chirp(ctx: AudioContext, out: AudioNode) {
  const notes = Math.floor(rand(2, 5));
  let t = ctx.currentTime + 0.05;
  const pitch = rand(2600, 3600);
  for (let i = 0; i < notes; i++) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const len = rand(0.05, 0.11);
    osc.frequency.setValueAtTime(pitch * rand(0.85, 1), t);
    osc.frequency.exponentialRampToValueAtTime(pitch * rand(1.15, 1.45), t + len);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand(-0.8, 0.8);
    osc.connect(gain).connect(pan).connect(out);
    osc.start(t);
    osc.stop(t + len + 0.02);
    t += len + rand(0.04, 0.12);
  }
}

/** Distant bamboo being split: two or three dull wooden knocks. */
function knock(ctx: AudioContext, out: AudioNode) {
  const hits = Math.floor(rand(2, 4));
  let t = ctx.currentTime + 0.05;
  for (let i = 0; i < hits; i++) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(rand(380, 460), t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.09);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.07, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.15);
    t += rand(0.28, 0.42);
  }
}

/** Bamboo wind chime: a few hollow pentatonic tones. */
function windChime(ctx: AudioContext, out: AudioNode) {
  const scale = [392, 440, 523.25, 587.33, 659.25, 783.99];
  let t = ctx.currentTime + 0.05;
  for (let i = 0; i < Math.floor(rand(2, 5)); i++) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = scale[Math.floor(Math.random() * scale.length)]!;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.035, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 1.5);
    t += rand(0.12, 0.35);
  }
}

/** Start the village soundscape (no-op if already playing or audio is unavailable). */
export function startAmbience() {
  if (running) return;
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2.5);
    master.connect(ctx.destination);

    // Wind through bamboo leaves: filtered noise that swells and fades slowly.
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer(ctx, 6);
    wind.loop = true;
    const leaves = ctx.createBiquadFilter();
    leaves.type = 'bandpass';
    leaves.frequency.value = 700;
    leaves.Q.value = 0.6;
    const swell = ctx.createGain();
    swell.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const depth = ctx.createGain();
    depth.gain.value = 0.035;
    lfo.connect(depth).connect(swell.gain);
    wind.connect(leaves).connect(swell).connect(master);
    wind.start();
    lfo.start();

    const timers: number[] = [];
    const every = (min: number, max: number, play: () => void) => {
      const next = () => {
        timers.push(
          window.setTimeout(
            () => {
              if (!document.hidden) play();
              next();
            },
            rand(min, max),
          ),
        );
      };
      next();
    };
    every(3500, 9000, () => chirp(ctx, master));
    every(9000, 20000, () => knock(ctx, master));
    every(14000, 30000, () => windChime(ctx, master));
    running = { master, wind, lfo, timers };
  } catch {
    // Audio is decoration only.
  }
}

/** Fade the soundscape out and stop it. */
export function stopAmbience() {
  const current = running;
  if (!current) return;
  running = undefined;
  current.timers.forEach((id) => window.clearTimeout(id));
  try {
    const ctx = current.master.context;
    current.master.gain.cancelScheduledValues(ctx.currentTime);
    current.master.gain.setValueAtTime(current.master.gain.value, ctx.currentTime);
    current.master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    current.wind.stop(ctx.currentTime + 0.9);
    current.lfo.stop(ctx.currentTime + 0.9);
    window.setTimeout(() => current.master.disconnect(), 1000);
  } catch {
    // Already stopped.
  }
}
