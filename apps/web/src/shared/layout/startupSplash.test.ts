import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
const script = html.match(/<script id="vc-startup-splash">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('Missing startup splash script');

type Transition = { target: unknown; propertyName: string };

function start(
  path = '/showroom',
  {
    reduced = false,
    ready = false,
    storage = new Map<string, string>(),
    blocked = false,
    observerFails = false,
  } = {},
) {
  const listeners = new Map<string, (event: Transition) => void>();
  const splash = {
    classList: { add: vi.fn() },
    addEventListener: (name: string, fn: (event: Transition) => void) => listeners.set(name, fn),
    removeEventListener: (name: string) => listeners.delete(name),
    remove: vi.fn(),
  };
  const template = { content: { firstElementChild: splash }, remove: vi.fn() };
  const root = { querySelector: (selector: string) => ready && selector === 'main, h1' };
  const append = vi.fn();
  const disconnect = vi.fn();
  let onMutation = () => {};
  let frame: (() => void) | undefined;
  let decode: () => void = () => {};
  const image = vi.fn(function () {
    return { decode: () => new Promise<void>((resolve) => (decode = resolve)) };
  });
  const timers = new Map<number, () => void>();
  runInNewContext(script!, {
    document: {
      body: { append },
      getElementById: (id: string) => (id === 'root' ? root : template),
    },
    location: { pathname: path },
    matchMedia: () => ({ matches: reduced }),
    sessionStorage: blocked
      ? undefined
      : {
          getItem: (key: string) => storage.get(key),
          setItem: (key: string, value: string) => storage.set(key, value),
        },
    MutationObserver: class {
      constructor(handler: () => void) {
        if (observerFails) throw new Error('Observer unavailable');
        onMutation = handler;
      }
      observe() {}
      disconnect = disconnect;
    },
    Image: image,
    requestAnimationFrame: (fn: () => void) => {
      frame = fn;
      return 1;
    },
    cancelAnimationFrame: () => {
      frame = undefined;
    },
    setTimeout: (fn: () => void, delay: number) => {
      timers.set(delay, fn);
      return delay;
    },
    clearTimeout: (id: number) => timers.delete(id),
  });
  return {
    append,
    splash,
    image,
    disconnect,
    template,
    listeners,
    timers,
    paint: () => {
      const callback = frame;
      frame = undefined;
      callback?.();
    },
    render: () => {
      ready = true;
      onMutation();
    },
    decode: async () => {
      decode();
      await Promise.resolve();
    },
    expire: (ms: number) => {
      const handler = timers.get(ms);
      expect(handler).toBeDefined();
      timers.delete(ms);
      handler!();
    },
  };
}

describe('startup splash', () => {
  it('renders 17 fan panels and two outer guards in one decorative fading layer', () => {
    expect(html.match(/class="vc-startup-splash-fold"/g)).toHaveLength(19);
    expect(html).toContain('class="vc-startup-splash" aria-hidden="true" inert');
    expect(html).toMatch(/\.vc-startup-splash\s*\{[^}]+pointer-events:\s*none/s);
    expect(html).toMatch(/animation:\s*vc-startup-splash-open 760ms/);
    expect(html).toMatch(/transition:\s*opacity 140ms/);
    expect(html).not.toMatch(
      /#root\s*\{[^}]*visibility:\s*hidden|html[^{]*\{[^}]*overflow:\s*hidden/,
    );
  });

  it.each(['/lo/CS-123', '/LO/A', '/%6co/A', '/dang-nhap', '/dang-ky/nghe-nhan', '/%zz'])(
    'skips %s without fetching artwork',
    (path) => {
      const run = start(path);
      run.paint();
      expect(run.append).not.toHaveBeenCalled();
      expect(run.image).not.toHaveBeenCalled();
      expect(run.template.remove).toHaveBeenCalledOnce();
      expect(run.timers.size).toBe(0);
    },
  );

  it.each([{ reduced: true }, { ready: true }])(
    'skips reduced motion or an already rendered page: %o',
    (opts) => {
      const run = start('/', opts);
      run.paint();
      expect(run.append).not.toHaveBeenCalled();
      expect(run.image).not.toHaveBeenCalled();
    },
  );

  it('marks only an eligible visit and skips later documents in the same session', () => {
    const storage = new Map<string, string>();
    start('/dang-nhap', { storage });
    expect(start('/', { storage }).append).toHaveBeenCalledOnce();
    const reload = start('/', { storage });
    reload.paint();
    expect(reload.append).not.toHaveBeenCalled();
    expect(reload.image).not.toHaveBeenCalled();
    expect(start('/').append).toHaveBeenCalledOnce();
  });

  it('removes immediately and cancels pending work if React renders before the first frame', () => {
    const run = start();
    run.render();
    run.paint();
    expect(run.image).not.toHaveBeenCalled();
    expect(run.splash.remove).toHaveBeenCalledOnce();
    expect(run.disconnect).toHaveBeenCalledOnce();
    expect(run.timers.size).toBe(0);
  });

  it.each(['transitionend', 'transitioncancel'])(
    'cleans up on opacity %s without waiting for artwork or the full animation',
    async (event) => {
      const run = start();
      run.paint();
      run.render();
      expect(run.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
      await run.decode();
      expect(run.splash.classList.add).not.toHaveBeenCalledWith('vc-startup-splash-art-ready');
      expect([...run.timers.keys()]).toEqual([220]);
      const notify = run.listeners.get(event)!;
      notify({ target: {}, propertyName: 'opacity' });
      notify({ target: run.splash, propertyName: 'transform' });
      expect(run.splash.remove).not.toHaveBeenCalled();
      notify({ target: run.splash, propertyName: 'opacity' });
      run.render();
      expect(run.splash.remove).toHaveBeenCalledOnce();
      expect(run.append).toHaveBeenCalledOnce();
      expect(run.disconnect).toHaveBeenCalledOnce();
      expect(run.listeners.size).toBe(0);
      expect(run.timers.size).toBe(0);
    },
  );

  it('opens decoded artwork and fails open when storage, route readiness and transition events are unavailable', async () => {
    const run = start('/', { blocked: true });
    run.paint();
    await run.decode();
    expect(run.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-art-ready');
    run.expire(5000);
    expect(run.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-leaving');
    run.expire(220);
    expect(run.splash.remove).toHaveBeenCalledOnce();
    expect(run.timers.size).toBe(0);
    expect(run.listeners.size).toBe(0);
  });

  it('leaves the page accessible if observation fails', () => {
    const run = start('/', { observerFails: true });
    expect(run.append).not.toHaveBeenCalled();
    expect(run.timers.size).toBe(0);
    expect(run.template.remove).toHaveBeenCalledOnce();
  });
});
