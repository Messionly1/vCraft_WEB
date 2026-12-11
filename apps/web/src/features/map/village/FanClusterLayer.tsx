// Cụm quạt trên bản đồ (SCR-07): ở mức zoom hiện tại, các xưởng có ghim chồng lên nhau được gom dưới
// một bó quạt gập kèm số xưởng. Chạm (hoặc Enter) vào bó quạt: các xưởng xòe ra theo một cung như nan
// quạt quanh khuy, mỗi nan nối khuy với ghim của một xưởng. Chạm ra ngoài bản đồ hoặc đổi zoom để gập
// lại. Xưởng đang được chọn (thẻ bên cạnh, hành trình) luôn được xòe ra để thấy được.
import { divIcon, point, type DivIcon } from 'leaflet';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Marker, useMap, useMapEvents } from 'react-leaflet';
import type { Pin } from '../VillageMap';
import { centroid, clusterPoints, fanOffsets, spreadRadius, type Point } from './fanCluster';

export interface Placement {
  position: [number, number];
  /** False while the pin is tucked inside a folded cluster. */
  visible: boolean;
}

const FOLDED =
  '<g transform="rotate(-20)"><path d="M-3 4L3 4L5.5 -17L-5.5 -17Z" fill="#8B5A2B" stroke="#FCF9F2" stroke-width="1.4" stroke-linejoin="round"/></g>' +
  '<g transform="rotate(20)"><path d="M-3 4L3 4L5.5 -17L-5.5 -17Z" fill="#6B5E50" stroke="#FCF9F2" stroke-width="1.4" stroke-linejoin="round"/></g>' +
  '<path d="M-3 4L3 4L6 -19L-6 -19Z" fill="#C4362A" stroke="#F6CF5A" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<circle r="3" cy="4" fill="#3A2412" stroke="#F6CF5A" stroke-width="1.2"/>';

const icons = new Map<string, DivIcon>();

function clusterIcon(count: number, open: boolean, offsets: Point[]): DivIcon {
  const key = `${count}-${open}`;
  let icon = icons.get(key);
  if (icon) return icon;
  if (!open) {
    icon = divIcon({
      className: 'vc-pin-icon',
      html:
        `<span aria-hidden="true" class="vc-fanclu">` +
        `<svg viewBox="-24 -24 48 34" width="48" height="34">${FOLDED}</svg>` +
        `<span class="vc-fanclu-count">${count}</span></span>`,
      iconSize: [48, 48],
      iconAnchor: [24, 36],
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
    // The marker itself is only the 28 px hub (what takes the click); the ribs and paper overflow it
    // without catching pointer events, so the spread pins and the map underneath stay clickable.
    icon = divIcon({
      className: 'vc-pin-icon',
      html:
        `<span aria-hidden="true" class="vc-fanclu is-open">` +
        `<svg viewBox="${-(r + pad)} ${-(r + pad)} ${w} ${h}" width="${w}" height="${h}" ` +
        `style="left:${14 - (r + pad)}px;top:${14 - (r + pad)}px">${paper}${ribs}</svg>` +
        `<svg viewBox="-14 -14 28 28" width="28" height="28" class="vc-fanclu-hubsvg">` +
        `<circle r="8" class="vc-fanclu-hub"/><path d="M-3 -3L3 3M3 -3L-3 3" class="vc-fanclu-x"/></svg></span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }
  icons.set(key, icon);
  return icon;
}

export function FanClusterLayer({
  pins,
  focusId,
  children,
}: {
  pins: Pin[];
  /** Workshop that must be visible (hovered card, tour stop, flight target). */
  focusId: string | undefined;
  children: (place: (pin: Pin) => Placement) => ReactNode;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  const [openKey, setOpenKey] = useState<string>();
  const syncZoom = () => setZoom(map.getZoom());
  useMapEvents({ zoomend: syncZoom, moveend: syncZoom, click: () => setOpenKey(undefined) });
  // FitWorkshops frames the pins (without animation) in an effect that runs before this layer
  // listens, so read the zoom again after mount and whenever the set of pins changes.
  useEffect(syncZoom, [map, pins]);
  // A new zoom regroups the pins: fold whatever was spread.
  useEffect(() => setOpenKey(undefined), [zoom]);

  const groups = useMemo(() => {
    const points = pins.map((pin) => {
      const p = map.project([pin.latitude, pin.longitude], zoom);
      return { x: p.x, y: p.y };
    });
    return clusterPoints(points)
      .filter((members) => members.length > 1)
      .map((members) => {
        const center = centroid(members.map((i) => points[i]!));
        return {
          key: members.map((i) => pins[i]!.showroomId).join(','),
          members: members.map((i) => pins[i]!),
          center,
          offsets: fanOffsets(members.length),
        };
      });
  }, [map, pins, zoom]);

  const placements = new Map<string, Placement>();
  const toLatLng = (p: Point): [number, number] => {
    const ll = map.unproject(point(p.x, p.y), zoom);
    return [ll.lat, ll.lng];
  };
  const isOpen = (group: (typeof groups)[number]) =>
    group.key === openKey || group.members.some((pin) => pin.showroomId === focusId);
  for (const group of groups) {
    const open = isOpen(group);
    group.members.forEach((pin, i) => {
      const o = group.offsets[i]!;
      placements.set(pin.showroomId, {
        position: open ? toLatLng({ x: group.center.x + o.x, y: group.center.y + o.y }) : toLatLng(group.center),
        visible: open,
      });
    });
  }
  const place = (pin: Pin): Placement =>
    placements.get(pin.showroomId) ?? { position: [pin.latitude, pin.longitude], visible: true };

  return (
    <>
      {groups.map((group) => {
        const open = isOpen(group);
        return (
          <Marker
            key={group.key}
            position={toLatLng(group.center)}
            icon={clusterIcon(group.members.length, open, group.offsets)}
            zIndexOffset={open ? -500 : 500}
            title={
              open
                ? 'Gập các xưởng lại'
                : `${group.members.length} xưởng ở gần nhau: ${group.members.map(({ name }) => name).join(', ')}. Bấm để xòe ra`
            }
            eventHandlers={{ click: () => setOpenKey(open ? undefined : group.key) }}
          />
        );
      })}
      {children(place)}
    </>
  );
}
