import type { CSSProperties } from 'react';
import type { Schemas } from '../api/client';

// Shared-element page transitions (View Transitions API, through React Router's `viewTransition`).
// A list card names its image only while it is the one being opened; the detail page always names
// its main image, so the browser morphs one into the other. Browsers without the API just navigate.

export type MediaKind = 'product' | 'showroom';

/** Router state a card passes on, so the detail page can show the image before its data loads. */
export interface MediaHandoff {
  media?: Schemas['ImageRef'] | null;
}

export function mediaName(kind: MediaKind, id: string) {
  return `vc-${kind}-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

export function mediaStyle(name: string | false | undefined): CSSProperties | undefined {
  return name ? { viewTransitionName: name, viewTransitionClass: 'vc-media' } : undefined;
}

export function handoffMedia(state: unknown): Schemas['ImageRef'] | undefined {
  const media = (state as MediaHandoff | null)?.media;
  return media ?? undefined;
}

export function supportsViewTransitions() {
  return typeof document !== 'undefined' && 'startViewTransition' in document;
}
