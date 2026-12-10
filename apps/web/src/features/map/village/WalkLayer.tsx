// Người đội nón lá đi bộ giữa các xưởng, để lại dấu chân trên tuyến (TASK-MAP-01).
// Vẽ thẳng bằng Leaflet (marker + layerGroup), không qua React, để chạy mượt mỗi khung hình.
import { divIcon, layerGroup, marker, type LayerGroup, type Marker } from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { distanceM, type Point } from '../tour';
import { bearing, easeInOut, footprints, legDuration, lerpPoint, type Step } from './walk';

const WALKER = divIcon({
  className: 'vc-walker-icon',
  html:
    '<span aria-hidden="true" class="vc-walker"><span class="vc-walker-shadow"></span>' +
    '<span class="vc-walker-face"><svg viewBox="-17 -40 34 44" width="34" height="44">' +
    // the fan carried over the shoulder
    '<path d="M6 -14L19 -27A17 17 0 0 1 21 -9Z" fill="#C4362A" stroke="#F6CF5A" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M6 -14L22 -19" stroke="#F6CF5A" stroke-width=".8"/>' +
    // legs
    '<path class="vc-leg-a" d="M-2 -6L-4 3" stroke="#2B2118" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path class="vc-leg-b" d="M2 -6L4 3" stroke="#2B2118" stroke-width="2.6" stroke-linecap="round"/>' +
    // áo nâu
    '<path d="M-6 -6L-5 -20Q0 -23 5 -20L6 -6Z" fill="#6E4622"/>' +
    '<path d="M4 -18L8 -14" stroke="#6E4622" stroke-width="2.6" stroke-linecap="round"/>' +
    // head and nón lá
    '<circle cy="-24" r="3.6" fill="#E8C9A0"/>' +
    '<path d="M-12 -25L0 -37L12 -25Q0 -22 -12 -25Z" fill="#E9D2A0" stroke="#A8733A" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M-6 -28.5L6 -28.5M-3 -32L3 -32" stroke="#C7A267" stroke-width=".7"/>' +
    '</svg></span></span>',
  iconSize: [34, 44],
  iconAnchor: [17, 40],
});

function stepIcon(heading: number, side: -1 | 1) {
  return divIcon({
    className: 'vc-step-icon',
    html: `<span aria-hidden="true" class="vc-step" style="transform:rotate(${Math.round(heading)}deg) translateX(${side * 5}px)"></span>`,
    iconSize: [8, 8],
    iconAnchor: [4, 4],
  });
}

interface Props {
  /** Stops in walking order. */
  route: readonly Point[];
  /** Current stop, or -1 when no walk is on. */
  stop: number;
  reduced: boolean;
}

export function WalkLayer({ route, stop, reduced }: Props) {
  const map = useMap();
  const routeRef = useRef(route);
  routeRef.current = route;
  const state = useRef<{ walker?: Marker; steps?: LayerGroup; at: number }>({ at: -1 });

  // Clear everything when the map goes away.
  useEffect(
    () => () => {
      const s = state.current;
      s.walker?.remove();
      s.steps?.remove();
      state.current = { at: -1 };
    },
    [map],
  );

  useEffect(() => {
    const s = state.current;
    const to = stop >= 0 ? routeRef.current[stop] : undefined;
    if (!to) {
      s.walker?.remove();
      s.steps?.remove();
      state.current = { at: -1 };
      return;
    }
    const from = s.at >= 0 && stop === s.at + 1 ? routeRef.current[s.at] : undefined;
    s.at = stop;
    const steps = (s.steps ??= layerGroup().addTo(map));
    const walker = (s.walker ??= marker([to.latitude, to.longitude], {
      icon: WALKER,
      interactive: false,
      keyboard: false,
      zIndexOffset: 2000,
    }).addTo(map));
    // Going back or jumping: just stand at the stop.
    if (!from) {
      walker.setLatLng([to.latitude, to.longitude]);
      return;
    }

    const heading = bearing(from, to);
    const prints = footprints(from, to);
    const el = walker.getElement();
    el?.classList.toggle('is-west', heading > 180);
    const put = (p: Step) =>
      marker([p.latitude, p.longitude], {
        icon: stepIcon(heading, p.side),
        interactive: false,
        keyboard: false,
      }).addTo(steps);

    if (reduced) {
      prints.forEach(put);
      walker.setLatLng([to.latitude, to.longitude]);
      return;
    }

    const duration = legDuration(distanceM(from, to));
    let placed = 0;
    let frame = 0;
    const start = performance.now();
    el?.classList.add('is-walking');
    const tick = (time: number) => {
      const p = Math.min(1, (time - start) / duration);
      const e = easeInOut(p);
      const here = lerpPoint(from, to, e);
      walker.setLatLng([here.latitude, here.longitude]);
      while (placed < prints.length && prints[placed]!.t <= e) put(prints[placed++]!);
      if (p < 1) frame = requestAnimationFrame(tick);
      else el?.classList.remove('is-walking');
    };
    frame = requestAnimationFrame(tick);
    // Interrupted (next stop, back, end): finish the leg at once.
    return () => {
      cancelAnimationFrame(frame);
      while (placed < prints.length) put(prints[placed++]!);
      walker.setLatLng([to.latitude, to.longitude]);
      el?.classList.remove('is-walking');
    };
  }, [map, stop, reduced]);

  return null;
}
