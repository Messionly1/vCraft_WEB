import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  LEAF,
  clipPath,
  fanPolygon,
  framePolygon,
  leafFrame,
  type LeafGeometry,
} from '../wall/fanShape';

// SCR-05: the main photo arrives as a folded fan, its bamboo ribs spread out and the paper opens
// into the full photo. Coming from the fan wall, the shared-element transition lands on the folded
// fan, so the two pages read as one motion. Plays on mount and (shorter) when the photo changes.

const GEOMETRY: LeafGeometry = { ...LEAF, aspect: 4 / 3 };
const RIBS = 13;

function frames(spans: number[]) {
  return spans.map((spanDeg) => clipPath(fanPolygon({ ...GEOMETRY, spanDeg })));
}

/** Keyframes of the clip: closed stick → open fan → full frame. */
export function openingKeyframes(full: boolean): Keyframe[] {
  const fan = frames(full ? [5, 5, 60, 120, 156, 156] : [110, 156]);
  const frame = clipPath(framePolygon(GEOMETRY));
  const offsets = full ? [0, 0.12, 0.35, 0.55, 0.7, 0.82] : [0, 0.45];
  return [
    ...fan.map((clip, i) => ({ clipPath: clip, offset: offsets[i] })),
    { clipPath: frame, offset: 1 },
  ];
}

function Ribs() {
  const { pivot, radius } = leafFrame(GEOMETRY);
  const W = 400;
  const H = W / GEOMETRY.aspect;
  const px = pivot.x * W;
  const py = pivot.y * W;
  const half = GEOMETRY.spanDeg / 2;
  return (
    <svg className="vc-open-ribs" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {Array.from({ length: RIBS }, (_, i) => {
        const angle = -half + (GEOMETRY.spanDeg * i) / (RIBS - 1);
        const guard = i === 0 || i === RIBS - 1;
        return (
          <line
            key={i}
            x1={px}
            y1={py}
            x2={px}
            y2={py - radius * W * (guard ? 1.02 : 0.98)}
            className={guard ? 'is-guard' : undefined}
            style={
              { '--a': `${angle}deg`, transformOrigin: `${px}px ${py}px` } as React.CSSProperties
            }
          />
        );
      })}
      <circle cx={px} cy={py} r={6} className="is-rivet" />
    </svg>
  );
}

export function FanOpening({ children, playKey }: { children: ReactNode; playKey: number }) {
  const photo = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // The photo shown on arrival opens in full; later photos (gallery) open quickly. Compared by key,
  // not a flag, so React StrictMode's double effect in dev still plays the full opening.
  const arrivalKey = useRef<number | null>(playKey);
  useLayoutEffect(() => {
    const node = photo.current;
    const root = box.current;
    if (!node || !root || !('animate' in node)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const full = playKey === arrivalKey.current;
    if (!full) arrivalKey.current = null;
    const duration = full ? 1900 : 650;
    root.classList.toggle('is-opening', full);
    const animation = node.animate(openingKeyframes(full), {
      duration,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      delay: full ? 150 : 0,
      fill: 'backwards',
    });
    void animation.finished.then(
      () => root.classList.remove('is-opening'),
      () => undefined,
    );
    return () => animation.cancel();
  }, [playKey]);
  return (
    <div ref={box} className="vc-open">
      <div ref={photo} className="vc-open-photo">
        {children}
      </div>
      <Ribs />
    </div>
  );
}
