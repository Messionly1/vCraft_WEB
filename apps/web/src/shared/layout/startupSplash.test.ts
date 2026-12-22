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
  const root = { style: { visibility: '' }, querySelector: () => (pageReady ? {} : null) };
  let onTransitionEnd: (event: { target: unknown; propertyName: string }) => void = () => {};
  let onAnimationEnd: (event: { target: unknown; animationName: string }) => void = () => {};
  let onAnimationCancel: (event: { target: unknown; animationName: string }) => void = () => {};
  const folds = Array.from({ length: 18 }, () => ({
    classList: { contains: (name: string) => name === 'vc-startup-splash-fold' },
  }));
  const splash = {
    classList: { add: vi.fn() },
    querySelectorAll: vi.fn(() => folds),
    addEventListener: vi.fn((name, callback) => {
      if (name === 'transitionend') onTransitionEnd = callback;
      if (name === 'animationend') onAnimationEnd = callback;
      if (name === 'animationcancel') onAnimationCancel = callback;
    }),
    removeEventListener: vi.fn(),
    remove: vi.fn(),
  };
  const template = { content: { firstElementChild: splash }, remove: vi.fn() };
  const documentElement = { classList: { add: vi.fn(), remove: vi.fn() } };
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
      documentElement,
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
    documentElement,
    splash,
    timers,
    image,
    root,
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
    finishOpening() {
      for (const fold of folds) {
        onAnimationEnd({ target: fold, animationName: 'vc-startup-splash-open' });
      }
    },
    cancelOpening() {
      onAnimationCancel({ target: folds[0], animationName: 'vc-startup-splash-open' });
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
      expect(setup.documentElement.classList.add).not.toHaveBeenCalled();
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

  it('waits for the fan opening and hold before fading after the page renders', () => {
    const setup = start('/');
    expect(setup.append).toHaveBeenCalledExactlyOnceWith(setup.splash);
    expect(setup.root.style.visibility).toBe('hidden');
    expect(setup.documentElement.classList.add).toHaveBeenCalledExactlyOnceWith(
      'vc-startup-splash-active',
    );
    expect(setup.observe).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      childList: true,
      subtree: true,
    });
    setup.paint();
    setup.mountToast();
    expect(setup.splash.classList.add).not.toHaveBeenCalled();
    setup.render();
    expect(setup.splash.classList.add).not.toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.finishOpening();
    expect(setup.splash.classList.add).not.toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.runTimer(120);
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
    expect(setup.root.style.visibility).toBe('visible');
    expect(setup.disconnect).toHaveBeenCalledOnce();
    expect([...setup.timers.values()].map((timer) => timer.delay)).toEqual([360]);
    setup.transitionEnd({}, 'opacity');
    setup.transitionEnd(setup.splash, 'transform');
    expect(setup.splash.remove).not.toHaveBeenCalled();
    setup.transitionEnd();
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.documentElement.classList.remove).toHaveBeenCalledExactlyOnceWith(
      'vc-startup-splash-active',
    );
    setup.render(); // A later route commit cannot restart the splash.
    expect(setup.append).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });

  it('keeps the splash covering the app when readiness happens before the first paint', () => {
    const setup = start('/');
    setup.render();
    setup.finishOpening();
    setup.runTimer(120);
    expect(setup.splash.classList.add).not.toHaveBeenCalledWith('vc-startup-splash-leaving');
    expect(setup.splash.remove).not.toHaveBeenCalled();

    setup.paint();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
  });

  it('starts opening only after decoding the artwork and waits for the animation to finish', async () => {
    const setup = start('/');
    setup.paint();
    expect(setup.splash.classList.add).not.toHaveBeenCalled();
    await setup.decodeArt();
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-art-ready');
    setup.render();
    expect(setup.splash.classList.add).not.toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.finishOpening();
    setup.runTimer(120);
    expect(setup.splash.classList.add).toHaveBeenLastCalledWith('vc-startup-splash-leaving');
    setup.runTimer(360);
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.documentElement.classList.remove).toHaveBeenCalledExactlyOnceWith(
      'vc-startup-splash-active',
    );
  });

  it('waits for first paint before dismissing when readiness and artwork decode are early', async () => {
    const setup = start('/');
    setup.render();
    await setup.decodeArt();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-art-ready');
    expect(setup.splash.remove).not.toHaveBeenCalled();
    setup.paint();
    setup.finishOpening();
    setup.runTimer(120);
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-leaving');
  });

  it('waits for a late artwork decode and the real opening animation', async () => {
    const setup = start('/');
    setup.paint();
    setup.render();
    await setup.decodeArt();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-art-ready');
    setup.finishOpening();
    setup.runTimer(120);
    expect(setup.splash.classList.add).toHaveBeenLastCalledWith('vc-startup-splash-leaving');
    setup.runTimer(360);
  });

  it('fails open after the deadline even if the application never commits', () => {
    const setup = start('/showroom');
    setup.paint();
    setup.runTimer(5000);
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.runTimer(360);
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.documentElement.classList.remove).toHaveBeenCalledExactlyOnceWith(
      'vc-startup-splash-active',
    );
    expect(setup.disconnect).toHaveBeenCalledOnce();
  });

  it('leaves the app unobstructed if the startup observer cannot be created', () => {
    const setup = start('/', { observerFails: true });
    expect(setup.append).not.toHaveBeenCalled();
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });
});
