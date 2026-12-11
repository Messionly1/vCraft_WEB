import { useEffect, useState } from 'react';
import { loadSwatch } from '../../prod/wall/swatch';
import { workshopPalette, type WorkshopPalette } from './workshopPalette';

const EMPTY: WorkshopPalette = { accent: null, chips: [] };
const COVER = 'img[fetchpriority="high"]';
const COVER_WAIT_MS = 3000;

type IdleWindow = Partial<Pick<Window, 'requestIdleCallback' | 'cancelIdleCallback'>>;

/**
 * Runs `start` once the page's priority (cover) image has loaded and the browser is idle, so the
 * thumbnails read for the palette never compete with the cover for bandwidth (NFR-02.5).
 * The cover may mount a little later than the page (ImageFrame waits for layout), so look for it
 * for up to COVER_WAIT_MS before giving up on it.
 */
function afterCover(start: () => void) {
  const idleApi = window as IdleWindow;
  let timer: number | undefined;
  let idle: number | undefined;
  let cover: HTMLImageElement | null = null;
  const go = () => {
    if (idleApi.requestIdleCallback) idle = idleApi.requestIdleCallback(start, { timeout: 2000 });
    else timer = window.setTimeout(start, 200);
  };
  const look = (waited: number) => {
    cover = document.querySelector<HTMLImageElement>(COVER);
    if (cover && !cover.complete) {
      cover.addEventListener('load', go, { once: true });
      cover.addEventListener('error', go, { once: true });
    } else if (cover || waited >= COVER_WAIT_MS) go();
    else timer = window.setTimeout(() => look(waited + 250), 250);
  };
  look(0);
  return () => {
    window.clearTimeout(timer);
    if (idle !== undefined) idleApi.cancelIdleCallback?.(idle);
    cover?.removeEventListener('load', go);
    cover?.removeEventListener('error', go);
  };
}

/** Palette of a workshop from its product thumbnails; empty until the photos are read. */
export function useWorkshopPalette(urls: string[]) {
  const key = urls.join('|');
  const [state, setState] = useState<{ key: string; palette: WorkshopPalette }>();
  useEffect(() => {
    if (!key) return;
    let live = true;
    const stop = afterCover(() => {
      void Promise.all(key.split('|').map((url) => loadSwatch(url))).then((swatches) => {
        if (live) setState({ key, palette: workshopPalette(swatches) });
      });
    });
    return () => {
      live = false;
      stop();
    };
  }, [key]);
  return state?.key === key ? state.palette : EMPTY;
}
