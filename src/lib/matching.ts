import { PublicCase, normalize } from "./types";
const stopWords = new Set([
  "na",
  "v",
  "s",
  "a",
  "u",
  "do",
  "se",
  "z",
  "je",
  "pri",
  "pobliz",
  "nalezeny",
  "ztraceny",
  "nejspis",
]);
function words(text: string) {
  return new Set(
    normalize(text)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !stopWords.has(w)),
  );
}
function overlap(a: string, b: string) {
  const x = words(a),
    y = words(b);
  return x.size && y.size
    ? [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size)
    : 0;
}
export function distanceKm(a: [number, number], b: [number, number]) {
  const r = (x: number) => (x * Math.PI) / 180;
  const lat = r(b[1] - a[1]),
    lng = r(b[0] - a[0]);
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function matchScore(a: PublicCase, b: PublicCase): number {
  if (
    a.kind === b.kind ||
    a.category !== b.category ||
    a.id === b.id ||
    b.status === "Vyřešeno" ||
    a.status === "Vyřešeno"
  )
    return 0;
  // Conflicting stated colors prevent matches based only on generic nouns.
  const colors = (item: PublicCase) => {
    const text = normalize(item.title + " " + item.description);
    return [
      "cern|tmav",
      "bil",
      "zelen",
      "modr",
      "cerven",
      "zlut",
      "hned",
    ].filter((pattern) => new RegExp("\\b(" + pattern + ")").test(text));
  };
  const colorsA = colors(a),
    colorsB = colors(b);
  if (
    colorsA.length &&
    colorsB.length &&
    !colorsA.some((color) => colorsB.includes(color))
  )
    return 0;
  const lost = a.kind === "lost" ? a : b,
    found = a.kind === "found" ? a : b;
  const days = (Date.parse(found.date) - Date.parse(lost.date)) / 86400000,
    distance = distanceKm(a.coordinates, b.coordinates);
  if (days < -2 || days > 30 || distance > 5) return 0;
  const text = overlap(
    a.title + " " + a.description,
    b.title + " " + b.description,
  );
  if (text < 0.15) return 0;
  return Math.round(
    25 +
      text * 35 +
      overlap(a.title, b.title) * 15 +
      Math.max(0, 1 - distance / 5) * 15 +
      Math.max(0, 1 - Math.abs(days) / 14) * 10,
  );
}
export function findMatches(item: PublicCase, cases: PublicCase[]) {
  return cases
    .map((candidate) => ({
      item: candidate,
      score: matchScore(item, candidate),
    }))
    .filter((m) => m.score >= 58)
    .sort((a, b) => b.score - a.score);
}
