import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
const script = html.match(/<script id="vc-startup-splash">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('Missing startup splash script');

function start(
  pathname: string,
  options: { ready?: boolean; observerFails?: boolean; reduced?: boolean } = {},
) {
  let pageReady = options.ready ?? false;
  const root = { querySelector: () => (pageReady ? {} : null) };
  let onTransitionEnd: (event: { target: unknown; propertyName: string }) => void = () => {};
  const splash = {
    classList: { add: vi.fn() },
    addEventListener: vi.fn((_, callback) => {
      onTransitionEnd = callback;
    }),
    removeEventListener: vi.fn(),
    remove: vi.fn(),
  };
  const template = { content: { firstElementChild: splash }, remove: vi.fn() };
  const append = vi.fn();
  const observe = vi.fn();
  const disconnect = vi.fn();
  let onMutation: () => void = () => {};
  let nextTimer = 0;
  const timers = new Map<number, { callback: () => void; delay: number }>();
  let onFrame: () => void = () => {};
  let resolveArt: () => void = () => {};
  const image = vi.fn(function () {
    return {
      decode: () =>
        new Promise<void>((resolve) => {
          resolveArt = resolve;
        }),
    };
  });

  class Observer {
    constructor(callback: () => void) {
      if (options.observerFails) throw new Error('Observer unavailable');
      onMutation = callback;
    }
    observe = observe;
    disconnect = disconnect;
  }

  runInNewContext(script!, {
    location: { pathname },
    matchMedia: () => ({ matches: options.reduced ?? false }),
    document: {
      body: { append },
      getElementById: (id: string) => (id === 'root' ? root : template),
    },
    MutationObserver: Observer,
    Image: image,
    requestAnimationFrame(callback: () => void) {
      onFrame = callback;
    },
    setTimeout(callback: () => void, delay: number) {
      const id = ++nextTimer;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout: (id: number) => timers.delete(id),
  });

  return {
    append,
    observe,
    disconnect,
    template,
    splash,
    timers,
    image,
    paint() {
      onFrame();
    },
    async decodeArt() {
      resolveArt();
      await Promise.resolve();
    },
    mountToast() {
      onMutation();
    },
    render() {
      pageReady = true;
      onMutation();
    },
    transitionEnd(target: unknown = splash, propertyName = 'opacity') {
      onTransitionEnd({ target, propertyName });
    },
    runTimer(delay: number) {
      const entry = [...timers].find(([, timer]) => timer.delay === delay);
      if (!entry) throw new Error(`No timer for ${delay} ms`);
      timers.delete(entry[0]);
      entry[1].callback();
    },
  };
}

describe('startup splash', () => {
  it.each(['/lo/CS-123', '/LO/CS-123', '/%6co/CS-123', '/dang-nhap', '/dang-ky/nghe-nhan', '/%zz'])(
    'skips direct QR/auth and malformed URLs: %s',
    (path) => {
      const setup = start(path);
      expect(setup.template.remove).toHaveBeenCalledOnce();
      expect(setup.append).not.toHaveBeenCalled();
      expect(setup.observe).not.toHaveBeenCalled();
      expect(setup.timers.size).toBe(0);
      expect(setup.image).not.toHaveBeenCalled();
    },
  );

  it('does not append over an already rendered app', () => {
    expect(start('/', { ready: true }).append).not.toHaveBeenCalled();
  });

  it('skips the splash when reduced motion is requested', () => {
    const setup = start('/', { reduced: true });
    expect(setup.template.remove).toHaveBeenCalledOnce();
    expect(setup.append).not.toHaveBeenCalled();
    expect(setup.timers.size).toBe(0);
  });

  it('keeps the splash over the empty toast region, then fades as soon as the page renders', () => {
    const setup = start('/');
    expect(setup.append).toHaveBeenCalledExactlyOnceWith(setup.splash);
    expect(setup.observe).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      childList: true,
      subtree: true,
    });
    setup.paint();
    setup.mountToast();
    expect(setup.splash.classList.add).not.toHaveBeenCalled();
    setup.render();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
    expect(setup.disconnect).toHaveBeenCalledOnce();
    expect([...setup.timers.values()].map((timer) => timer.delay)).toEqual([360]);
    setup.transitionEnd({}, 'opacity');
    setup.transitionEnd(setup.splash, 'transform');
    expect(setup.splash.remove).not.toHaveBeenCalled();
    setup.transitionEnd();
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    setup.render(); // A later route commit cannot restart the splash.
    expect(setup.append).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });

  it('starts opening only after decoding the artwork and never waits for it before dismissing', async () => {
    const setup = start('/');
    setup.paint();
    expect(setup.splash.classList.add).not.toHaveBeenCalled();
    await setup.decodeArt();
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-art-ready');
    setup.render();
    expect(setup.splash.classList.add).toHaveBeenLastCalledWith('vc-startup-splash-leaving');
    setup.runTimer(360);
    expect(setup.splash.remove).toHaveBeenCalledOnce();
  });

  it('removes an unpainted splash immediately and ignores a late artwork decode', async () => {
    const setup = start('/');
    setup.render();
    await setup.decodeArt();
    expect(setup.splash.classList.add).not.toHaveBeenCalled();
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });

  it('does not start opening while fading if the artwork decodes late', async () => {
    const setup = start('/');
    setup.paint();
    setup.render();
    await setup.decodeArt();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
    setup.runTimer(360);
  });

  it('fails open after the deadline even if the application never commits', () => {
    const setup = start('/showroom');
    setup.paint();
    setup.runTimer(5000);
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.runTimer(360);
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.disconnect).toHaveBeenCalledOnce();
  });

  it('leaves the app unobstructed if the startup observer cannot be created', () => {
    const setup = start('/', { observerFails: true });
    expect(setup.append).not.toHaveBeenCalled();
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });
});
