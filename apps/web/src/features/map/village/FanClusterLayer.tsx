// SCR-07: keep every workshop visible at the initial zoom and closer. When zoomed out,
// nearby pins fold into a fan that can be opened by pointer or keyboard.
import { divIcon, point, type DivIcon, type Marker as LeafletMarker } from 'leaflet';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import type { Pin } from '../VillageMap';
import {
  MARKER_SIZE,
  centroid,
  clusterPoints,
  fanOffsets,
  spaceMarkerPoints,
  spreadRadius,
  type Point,
} from './fanCluster';

export interface Placement {
  position: [number, number];
  /** False while the pin is tucked inside a folded cluster. */
  visible: boolean;
}

const folded = (anyOpen: boolean) =>
  '<g transform="rotate(-20)"><path d="M-3 4L3 4L5.5 -17L-5.5 -17Z" fill="#8B5A2B" stroke="#FCF9F2" stroke-width="1.4" stroke-linejoin="round"/></g>' +
  '<g transform="rotate(20)"><path d="M-3 4L3 4L5.5 -17L-5.5 -17Z" fill="#6B5E50" stroke="#FCF9F2" stroke-width="1.4" stroke-linejoin="round"/></g>' +
  `<path d="M-3 4L3 4L6 -19L-6 -19Z" fill="${anyOpen ? '#C4362A' : '#6B5E50'}" stroke="${anyOpen ? '#F6CF5A' : '#FCF9F2'}" stroke-width="1.6" stroke-linejoin="round"/>` +
  '<circle r="3" cy="4" fill="#3A2412" stroke="#F6CF5A" stroke-width="1.2"/>';

const icons = new Map<string, DivIcon>();
const markerSize: [number, number] = [MARKER_SIZE, MARKER_SIZE];
const markerAnchor: [number, number] = [MARKER_SIZE / 2, (MARKER_SIZE * 3) / 4];

function clusterIcon(count: number, open: boolean, offsets: Point[], openNow: number): DivIcon {
  const key = `${count}-${open}-${open ? 0 : Math.min(1, openNow)}`;
  let icon = icons.get(key);
  if (icon) return icon;
  if (!open) {
    icon = divIcon({
      className: 'vc-pin-icon',
      html:
        `<span aria-hidden="true" class="vc-fanclu">` +
        `<svg viewBox="-24 -24 48 34" width="48" height="34">${folded(openNow > 0)}</svg>` +
        `<span class="vc-fanclu-count">${count}</span>` +
        (openNow > 0 ? '<span class="vc-fanclu-open"></span>' : '') +
        `</span>`,
      iconSize: markerSize,
      iconAnchor: markerAnchor,
    });
  } else {
    const r = spreadRadius(count);
    const pad = 14;
    const w = 2 * (r + pad);
    const h = r + 2 * pad;
    const ribs = offsets
      .map(
        (o, i) =>
          `<line x1="0" y1="0" x2="${o.x}" y2="${o.y}" pathLength="1" style="--i:${i}" class="vc-fanclu-rib"/>`,
      )
      .join('');
    const first = offsets[0]!;
    const last = offsets[offsets.length - 1]!;
    const inner = 0.42;
    const paper =
      `<path class="vc-fanclu-paper" d="M${first.x * inner} ${first.y * inner}L${first.x} ${first.y}` +
      `A${r} ${r} 0 0 1 ${last.x} ${last.y}L${last.x * inner} ${last.y * inner}` +
      `A${r * inner} ${r * inner} 0 0 0 ${first.x * inner} ${first.y * inner}Z"/>`;
    // The hub keeps the same hit area as a regular marker. The paper and ribs are decorative.
    icon = divIcon({
      className: 'vc-pin-icon',
      html:
        `<span aria-hidden="true" class="vc-fanclu is-open">` +
        `<svg viewBox="${-(r + pad)} ${-(r + pad)} ${w} ${h}" width="${w}" height="${h}" ` +
        `style="left:${markerAnchor[0] - (r + pad)}px;top:${markerAnchor[1] - (r + pad)}px">${paper}${ribs}</svg>` +
        `<svg viewBox="-14 -14 28 28" width="28" height="28" class="vc-fanclu-hubsvg">` +
        `<circle r="8" class="vc-fanclu-hub"/><path d="M-3 -3L3 3M3 -3L-3 3" class="vc-fanclu-x"/></svg></span>`,
      iconSize: markerSize,
      iconAnchor: markerAnchor,
    });
  }
  icons.set(key, icon);
  return icon;
}

function ClusterMarker({
  position,
  icon,
  open,
  title,
  onToggle,
}: {
  position: Placement['position'];
  icon: DivIcon;
  open: boolean;
  title: string;
  onToggle: () => void;
}) {
  const marker = useRef<LeafletMarker>(null);
  useEffect(() => {
    const element = marker.current?.getElement();
    element?.setAttribute('title', title);
    element?.setAttribute('aria-expanded', String(open));
  }, [icon, open, title]);

  return (
    <Marker
      ref={marker}
      position={position}
      icon={icon}
      zIndexOffset={open ? -500 : 500}
      title={title}
      eventHandlers={{ click: onToggle }}
    />
  );
}

export function FanClusterLayer({
  pins,
  focusIds,
  children,
}: {
  pins: Pin[];
  /** Workshops to show spread when they sit in a cluster (flight target, hovered card, tour stop). */
  focusIds: (string | undefined)[];
  children: (place: (pin: Pin) => Placement) => ReactNode;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  /** Zoom that frames every workshop (set by FitWorkshops); pins are only gathered further out. */
  const [fitZoom, setFitZoom] = useState(() => map.getZoom());
  /** Clusters the viewer spread by hand. */
  const [spread, setSpread] = useState<ReadonlySet<string>>(() => new Set());
  /** Clusters the viewer folded by hand: they stay folded even when they hold a focused workshop. */
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
  const syncZoom = () => setZoom(map.getZoom());
  // FitWorkshops frames the pins (without animation) in an effect that runs before this layer
  // listens, so read the zoom again after mount and whenever the set of pins changes.
  // Keyed by the ids (like FitWorkshops): the parent passes a new array on every render.
  const pinsKey = pins.map(({ showroomId }) => showroomId).join(',');
  useEffect(() => {
    setZoom(map.getZoom());
    setFitZoom(map.getZoom());
  }, [map, pinsKey]);
  // A new zoom regroups the pins: start again from folded clusters.
  useEffect(() => {
    setSpread(new Set());
    setFolded(new Set());
  }, [zoom]);
  // A newly focused workshop must be visible again, even in a cluster folded before.
  const focusKey = focusIds.filter(Boolean).join(',');
  useEffect(() => setFolded(new Set()), [focusKey]);

  const { groups, singles } = useMemo(() => {
    const projected = pins.map((pin) => {
      const p = map.project([pin.latitude, pin.longitude], zoom);
      return { pin, point: { x: p.x, y: p.y } };
    });
    if (zoom >= fitZoom) return { groups: [], singles: projected };
    const buckets = clusterPoints(projected.map((entry) => entry.point));
    const groups = buckets.flatMap((bucket) => {
      if (bucket.length === 1) return [];
      const entries = bucket.map((i) => projected[i]!);
      const members = entries.map(({ pin }) => pin);
      return [
        {
          key: members.map(({ showroomId }) => showroomId).join(','),
          members,
          center: centroid(entries.map((entry) => entry.point)),
          offsets: fanOffsets(members.length),
        },
      ];
    });
    const solos = buckets.filter((bucket) => bucket.length === 1).map(([i]) => projected[i!]!);
    return { groups, singles: solos };
  }, [map, pins, zoom, fitZoom]);

  const isOpen = (group: (typeof groups)[number]) =>
    !folded.has(group.key) &&
    (spread.has(group.key) || group.members.some((pin) => focusIds.includes(pin.showroomId)));
  const openKeys = groups.filter(isOpen).map(({ key }) => key);
  useMapEvents({
    zoomend: syncZoom,
    moveend: syncZoom,
    // A tap on the map folds every spread cluster.
    click: () => {
      if (openKeys.length === 0) return;
      setSpread(new Set());
      setFolded((current) => new Set([...current, ...openKeys]));
    },
  });
  const toggle = (key: string, open: boolean) => {
    const without = (set: ReadonlySet<string>) => new Set([...set].filter((k) => k !== key));
    if (open) {
      setSpread(without);
      setFolded((current) => new Set([...current, key]));
    } else {
      setFolded(without);
      setSpread((current) => new Set([...current, key]));
    }
  };

  const placements = new Map<string, Placement>();
  const leaders: { id: string; path: [Placement['position'], Placement['position']] }[] = [];
  const toLatLng = (p: Point): [number, number] => {
    const ll = map.unproject(point(p.x, p.y), zoom);
    return [ll.lat, ll.lng];
  };
  // Reserve space for visible standalone pins and cluster hubs before placing any spread pins.
  const basePoints = spaceMarkerPoints([
    ...groups.map(({ center }) => center),
    ...singles.map((entry) => entry.point),
  ]);
  const groupPoints = basePoints.slice(0, groups.length);
  const setVisible = (
    pin: Pin,
    preferred: Point,
    display: Point,
    origin: Placement['position'],
  ) => {
    const moved = preferred !== display;
    const position = moved ? toLatLng(display) : origin;
    placements.set(pin.showroomId, { position, visible: true });
    if (moved) leaders.push({ id: pin.showroomId, path: [origin, position] });
  };
  singles.forEach(({ pin, point: preferred }, i) =>
    setVisible(pin, preferred, basePoints[groups.length + i]!, [pin.latitude, pin.longitude]),
  );
  const spreadPins = groups.flatMap((group, i) => {
    const hub = groupPoints[i]!;
    if (isOpen(group)) {
      return group.members.map((pin, index) => {
        const offset = group.offsets[index]!;
        return { pin, preferred: { x: hub.x + offset.x, y: hub.y + offset.y } };
      });
    }
    for (const pin of group.members) {
      placements.set(pin.showroomId, { position: [pin.latitude, pin.longitude], visible: false });
    }
    return [];
  });
  const spreadPoints = spaceMarkerPoints(
    spreadPins.map(({ preferred }) => preferred),
    basePoints,
  );
  spreadPins.forEach(({ pin, preferred }, i) =>
    setVisible(pin, preferred, spreadPoints[i]!, toLatLng(preferred)),
  );
  const place = (pin: Pin): Placement =>
    placements.get(pin.showroomId) ?? { position: [pin.latitude, pin.longitude], visible: true };

  return (
    <>
      {leaders.map(({ id, path }) => (
        <Polyline
          key={id}
          positions={path}
          pathOptions={{ color: '#6b5e50', weight: 2, dashArray: '3 4' }}
          interactive={false}
        />
      ))}
      {groups.map((group, i) => {
        const open = isOpen(group);
        const openNow = group.members.filter(({ isOpenNow }) => isOpenNow).length;
        return (
          <ClusterMarker
            key={group.key}
            position={toLatLng(groupPoints[i]!)}
            icon={clusterIcon(group.members.length, open, group.offsets, openNow)}
            open={open}
            title={
              open
                ? 'Gập các xưởng lại'
                : `${group.members.length} xưởng ở gần nhau (${openNow} đang mở cửa): ${group.members.map(({ name }) => name).join(', ')}. Bấm để xòe ra`
            }
            onToggle={() => toggle(group.key, open)}
          />
        );
      })}
      {children(place)}
    </>
  );
}
