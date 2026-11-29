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
  if (compareModels(a.title, b.title).conflict || haveConflictingColors(a, b))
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

export const possibleThreshold = 58;
export const strongThreshold = 75;
const colorWord =
  /^(cern|tmav|bil|zelen|modr|cerven|zlut|hned|sed)(?:y|a|e|ou|em|eho|emu|ych|ymi|im|i)?$/;

function statedColors(item: PublicCase) {
  const read = (text: string) =>
    [...words(text)].flatMap((word) => {
      const color = colorWord.exec(word)?.[1];
      return color && color !== "tmav" ? [color] : [];
    });

  // A title color describes the item more directly than colors of accessories.
  const titleColors = read(item.title);
  return titleColors.length ? titleColors : read(item.description);
}

function haveConflictingColors(a: PublicCase, b: PublicCase) {
  const first = statedColors(a);
  const second = statedColors(b);
  return (
    first.length > 0 &&
    second.length > 0 &&
    !first.some((color) => second.includes(color))
  );
}

const generic =
  /^(?:batoh|task|telefon|mobil|kryt|klic|pes|ps|kock|zvire|sluchat|pouzd|penezen|barv|predmet|vec|ztrat|nalez|nasel|nasla|praz|praha|test|smyslen|pravdepodob|oblast|velk|mal|kus|pansk|damsk|detsk|stars|nov|bezdrat|kozen|plast)/;

function reportWords(text: string) {
  return new Set(
    [...words(text)].map((word) => {
      if (/[0-9]/.test(word)) return word;
      const color = colorWord.exec(word)?.[1];
      if (color) return color;
      const stem = word.replace(
        /(?:oveho|ovemu|ove|kami|ami|emi|ovi|ich|ech|em|ou|ho|mu|y|u|a|e|i)$/,
        "",
      );
      return stem.length >= 3 ? stem : word;
    }),
  );
}

function similarity(a: Set<string>, b: Set<string>) {
  const shared = [...a].filter((token) => b.has(token));
  return {
    shared,
    ratio: shared.length / Math.max(1, Math.min(a.size, b.size)),
  };
}

function modelCodes(title: string) {
  const tokens = normalize(title).match(/[a-z0-9]+/g) ?? [];
  const airPodsGeneration =
    /\bairpods pro (?:(?:gen|generace) )?([1-9]\d?)\b/.exec(
      tokens.join(" "),
    )?.[1];
  const codes = tokens.flatMap((token, index) => {
    if (/^(?:[2345]g|\d+(?:gb|tb))$/.test(token)) return [];
    if (/[a-z]/.test(token) && /[0-9]/.test(token)) return [token];
    const previous = tokens[index - 1] ?? "";
    if (
      /^\d{1,4}$/.test(token) &&
      /^(iphone|ipad|pixel|galaxy|nokia|xperia|thinkpad|surface|[a-z]{1,2})$/.test(
        previous,
      )
    )
      return [previous + token];
    return [];
  });
  if (airPodsGeneration) codes.push("airpods pro " + airPodsGeneration);
  return codes;
}

function compareModels(firstTitle: string, secondTitle: string) {
  const first = modelCodes(firstTitle);
  const second = modelCodes(secondTitle);
  const model = first.find((code) => second.includes(code));
  return { model, conflict: !model && first.length > 0 && second.length > 0 };
}

export function evaluateSharedMatch(a: PublicCase, b: PublicCase) {
  const empty = { score: 0, strong: false, reasons: [] as string[] };
  if (
    a.kind === b.kind ||
    a.owner === b.owner ||
    a.status === "Vyřešeno" ||
    b.status === "Vyřešeno" ||
    (a.category !== b.category &&
      a.category !== "Ostatní" &&
      b.category !== "Ostatní")
  )
    return empty;

  const [lost, found] = a.kind === "lost" ? [a, b] : [b, a];
  const days = (Date.parse(found.date) - Date.parse(lost.date)) / 86_400_000;
  const distance = distanceKm(lost.coordinates, found.coordinates);
  const radius = ((lost.radius ?? 100) + (found.radius ?? 100)) / 1000;
  const gap = Math.max(0, distance - radius);
  if (days < -2 || days > 30 || gap > 5 || haveConflictingColors(a, b))
    return empty;

  const { model, conflict } = compareModels(a.title, b.title);
  const description = similarity(
    reportWords(a.title + " " + a.description),
    reportWords(b.title + " " + b.description),
  );
  const title = similarity(reportWords(a.title), reportWords(b.title));
  const distinctive = title.shared.filter(
    (word) => word.length >= 4 && !generic.test(word) && !colorWord.test(word),
  );
  if (conflict || (description.ratio < 0.15 && !model)) return empty;

  const sameCategory = a.category === b.category && a.category !== "Ostatní";
  if (!sameCategory && !model && distinctive.length < 2) return empty;
  const score = Math.min(
    100,
    Math.round(
      (sameCategory ? 25 : 14) +
        description.ratio * 35 +
        title.ratio * 15 +
        Math.max(0, 1 - gap / 5) *
          15 *
          Math.max(0.65, 1 - Math.max(0, radius - 0.5) / 5) +
        Math.max(0, 1 - Math.abs(days) / 14) * 10 +
        (model ? 12 : 0),
    ),
  );
  const reasons = [
    ...(model ? [`Společné označení modelu ${model.toUpperCase()}`] : []),
    ...(sameCategory ? [`Stejná kategorie · ${a.category}`] : []),
    ...(description.ratio >= 0.25 ? ["Podobný veřejný popis"] : []),
    ...(distance <= radius
      ? ["Přibližné oblasti se překrývají"]
      : gap <= 1
        ? ["Hlášení jsou poblíž sebe"]
        : []),
    ...(days === 0
      ? ["Stejné datum události"]
      : days > 0 && days <= 3
        ? ["Nález krátce po ztrátě"]
        : []),
  ];
  return {
    score,
    strong:
      score >= strongThreshold &&
      days >= 0 &&
      (Boolean(model) || distinctive.length >= 2),
    reasons,
  };
}

export function findSharedMatches(item: PublicCase, cases: PublicCase[]) {
  return cases
    .map((candidate) => ({
      item: candidate,
      ...evaluateSharedMatch(item, candidate),
    }))
    .filter((candidate) => candidate.score >= possibleThreshold)
    .sort((a, b) => b.score - a.score);
}
