import boundary from "./prague-boundary.json";

type Point = [number, number];

// OpenStreetMap relation 435541, simplified using the Nominatim polygon endpoint.
export const pragueRing = boundary as Point[];
export const pragueBounds: [Point, Point] = [
  [14.21, 49.93],
  [14.72, 50.19],
];
export const areaSizes = [100, 250, 500, 1000] as const;
export const praguePlaces: { name: string; point: Point }[] = [
  { name: "Anděl, Praha 5", point: [14.404, 50.071] },
  { name: "Hlavní nádraží, Praha 2", point: [14.435, 50.083] },
  { name: "Letná, Praha 7", point: [14.422, 50.096] },
  { name: "Náměstí Míru, Praha 2", point: [14.437, 50.075] },
  { name: "Můstek, Praha 1", point: [14.424, 50.084] },
  { name: "Palmovka, Praha 8", point: [14.475, 50.104] },
];

export function inPrague(point: Point) {
  const [x, y] = point;
  if (!(x >= 14.224 && x <= 14.707 && y >= 49.941 && y <= 50.178)) return false;
  let inside = false;
  for (let i = 0, j = pragueRing.length - 1; i < pragueRing.length; j = i++) {
    const [ax, ay] = pragueRing[i];
    const [bx, by] = pragueRing[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
  }
  return inside;
}

export function approximatePraguePoint(point: Point): Point | undefined {
  if (!inPrague(point)) return;
  const [x, y] = point.map((value) => Math.round(value * 1000));
  const rounded: Point = [x / 1000, y / 1000];
  if (inPrague(rounded)) return rounded;
  const nearby: Point[] = [];
  for (const dx of [-1, 0, 1]) {
    for (const dy of [-1, 0, 1])
      nearby.push([(x + dx) / 1000, (y + dy) / 1000]);
  }
  const distance = ([a, b]: Point) =>
    Math.hypot((a - point[0]) * 0.64, b - point[1]);
  return nearby.filter(inPrague).sort((a, b) => distance(a) - distance(b))[0];
}
