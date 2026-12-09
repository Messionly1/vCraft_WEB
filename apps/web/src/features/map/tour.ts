// Hành trình một buổi qua các xưởng: thứ tự đi (láng giềng gần nhất từ tâm làng), quãng đường
// và thời gian đi bộ ước tính. Thuần tính toán, không phụ thuộc bản đồ.

export interface Point {
  latitude: number;
  longitude: number;
}

const EARTH_M = 6_371_000;
/** Walking pace through village lanes, metres per minute (about 4.5 km/h). */
const WALK_M_PER_MIN = 75;
/** Time spent at each workshop: watching, asking, taking photos. */
export const VISIT_MIN = 20;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres. */
export function distanceM(a: Point, b: Point) {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Order the stops by always walking to the nearest one not yet visited, starting at `start`. */
export function planTour<T extends Point>(stops: readonly T[], start: Point): T[] {
  const left = [...stops];
  const route: T[] = [];
  let here = start;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      if (distanceM(here, left[i]!) < distanceM(here, left[best]!)) best = i;
    }
    const [next] = left.splice(best, 1);
    route.push(next!);
    here = next!;
  }
  return route;
}

/** Walking distance along the route, from the first stop to the last. */
export function tourLength(route: readonly Point[]) {
  let total = 0;
  for (let i = 1; i < route.length; i++) total += distanceM(route[i - 1]!, route[i]!);
  return total;
}

/** Minutes for the whole outing: walking plus a visit at every stop. */
export function tourMinutes(route: readonly Point[]) {
  if (!route.length) return 0;
  return Math.round(tourLength(route) / WALK_M_PER_MIN) + route.length * VISIT_MIN;
}

/** "350 m" or "1,2 km". */
export function formatDistance(m: number) {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/** "45 phút" or "2 giờ 15 phút". */
export function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} phút`;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}
