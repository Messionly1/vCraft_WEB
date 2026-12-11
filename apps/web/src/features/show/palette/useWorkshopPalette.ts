import { useEffect, useState } from 'react';
import { loadSwatch } from '../../prod/wall/swatch';
import { workshopPalette, type WorkshopPalette } from './workshopPalette';

const EMPTY: WorkshopPalette = { accent: null, chips: [] };

/** Palette of a workshop from its product thumbnails; empty until the photos are read. */
export function useWorkshopPalette(urls: string[]) {
  const key = urls.join('|');
  const [state, setState] = useState<{ key: string; palette: WorkshopPalette }>();
  useEffect(() => {
    if (!key) return;
    let live = true;
    void Promise.all(key.split('|').map((url) => loadSwatch(url))).then((swatches) => {
      if (live) setState({ key, palette: workshopPalette(swatches) });
    });
    return () => {
      live = false;
    };
  }, [key]);
  return state?.key === key ? state.palette : EMPTY;
}
