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
  const root = { firstElementChild: options.ready ? {} : null };
  const splash = { classList: { add: vi.fn() }, remove: vi.fn() };
  const template = { content: { firstElementChild: splash }, remove: vi.fn() };
  const append = vi.fn();
  const observe = vi.fn();
  const disconnect = vi.fn();
  let onMutation: () => void = () => {};
  let nextTimer = 0;
  const timers = new Map<number, { callback: () => void; delay: number }>();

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
    render() {
      root.firstElementChild = {};
      onMutation();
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

  it('starts leaving immediately when the app renders, independently of the opening animation', () => {
    const setup = start('/');
    expect(setup.append).toHaveBeenCalledExactlyOnceWith(setup.splash);
    expect(setup.observe).toHaveBeenCalledOnce();
    setup.render();
    expect(setup.splash.classList.add).toHaveBeenCalledExactlyOnceWith('vc-startup-splash-leaving');
    expect(setup.disconnect).toHaveBeenCalledOnce();
    expect([...setup.timers.values()].map((timer) => timer.delay)).toEqual([150]);
    setup.runTimer(150);
    expect(setup.splash.remove).toHaveBeenCalledOnce();
    setup.render(); // A later route commit cannot restart the splash.
    expect(setup.append).toHaveBeenCalledOnce();
    expect(setup.timers.size).toBe(0);
  });

  it('fails open after the deadline even if the application never commits', () => {
    const setup = start('/showroom');
    setup.runTimer(5000);
    expect(setup.splash.classList.add).toHaveBeenCalledWith('vc-startup-splash-leaving');
    setup.runTimer(150);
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
