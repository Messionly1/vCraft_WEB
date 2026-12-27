import { useId } from 'react';
import { FULL_SPAN, STAGE_COUNT, paperFor, yardFolds } from './yard';

// One fan on the drying yard. Logged milestones are opened folds of dyed paper; the stages still to
// come stay folded behind the right guard stick. A finished batch is opened out and stamped.

const R = 100;
const R_IN = 34;

function polar(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)];
}

const f = (n: number) => n.toFixed(2);

function sector(from: number, to: number) {
  const [x1, y1] = polar(R, from);
  const [x2, y2] = polar(R, to);
  const [x3, y3] = polar(R_IN, to);
  const [x4, y4] = polar(R_IN, from);
  return `M${f(x1)} ${f(y1)}A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${R_IN} ${R_IN} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}

/** Folds as angle ranges, centred on the vertical. */
export function foldAngles(milestoneCount: number, completed: boolean) {
  const { open } = yardFolds(milestoneCount, completed);
  const width = completed ? FULL_SPAN / Math.max(open, 1) : FULL_SPAN / STAGE_COUNT;
  const start = -(open * width) / 2;
  return {
    folds: Array.from({ length: open }, (_, i) => [start + width * i, start + width * (i + 1)]),
    left: start,
    right: start + open * width,
  };
}

export function YardFan({
  id,
  milestoneCount,
  completed,
  shadow = false,
  photo,
}: {
  id: string;
  milestoneCount: number;
  completed: boolean;
  /** Draw only the silhouette (used for the shadow on the ground). */
  shadow?: boolean;
  /** The product's own photo, pasted on the opened folds like the painted leaf of a real fan. */
  photo?: string;
}) {
  const paper = paperFor(id);
  const clipId = `vc-yard-leaf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { folds, left, right } = foldAngles(milestoneCount, completed);
  const withPhoto = Boolean(photo) && !shadow && folds.length > 0;
  const guard = (angle: number) => polar(R + 4, angle);
  const [lx, ly] = guard(left);
  const [rx, ry] = guard(right);
  return (
    <svg viewBox="-110 -110 220 116" className="h-auto w-full" aria-hidden="true">
      {withPhoto && (
        <>
          <clipPath id={clipId}>
            {folds.map(([from, to], i) => (
              <path key={i} d={sector(from!, to!)} />
            ))}
          </clipPath>
          <image
            href={photo}
            x={-R}
            y={-R}
            width={2 * R}
            height={R}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        </>
      )}
      {folds.map(([from, to], i) => (
        <path
          key={i}
          d={sector(from!, to!)}
          className={shadow ? 'vc-yard-shade' : undefined}
          fill={
            shadow
              ? undefined
              : withPhoto
                ? i % 2
                  ? 'rgb(58 36 18 / 0.16)'
                  : 'rgb(252 249 242 / 0.06)'
                : i % 2
                  ? paper.fold
                  : paper.fill
          }
          stroke={shadow ? undefined : '#523419'}
          strokeOpacity="0.35"
          strokeWidth="0.8"
        />
      ))}
      {!shadow &&
        folds.slice(1).map(([from], i) => {
          const [x, y] = polar(R, from!);
          return (
            <line
              key={i}
              x1="0"
              y1="0"
              x2={f(x)}
              y2={f(y)}
              stroke="#A8733A"
              strokeOpacity="0.55"
              strokeWidth="1.1"
            />
          );
        })}
      {[
        [lx, ly],
        [rx, ry],
      ].map(([x, y], i) => (
        <line
          key={`g${i}`}
          x1="0"
          y1="0"
          x2={f(x!)}
          y2={f(y!)}
          className={shadow ? 'vc-yard-shade-stroke' : undefined}
          stroke={shadow ? undefined : '#6E4622'}
          strokeWidth={i === 1 && !completed && folds.length < STAGE_COUNT ? 5 : 3.2}
          strokeLinecap="round"
        />
      ))}
      {!shadow && <circle r="5" fill="#3A2412" stroke="#D3AC72" strokeWidth="1.5" />}
      {!shadow && completed && (
        <g transform="translate(70 -18) rotate(-12)">
          <rect x="-24" y="-11" width="48" height="22" rx="2" fill="#FCF9F2" fillOpacity="0.85" />
          <rect
            x="-24"
            y="-11"
            width="48"
            height="22"
            rx="2"
            fill="none"
            stroke="#B3261E"
            strokeWidth="1.8"
          />
          <text y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B3261E">
            ĐÃ THU
          </text>
        </g>
      )}
    </svg>
  );
}
