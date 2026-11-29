import { test } from "node:test";
import assert from "node:assert/strict";
import { seedData } from "../src/lib/seed";
import {
  distanceKm,
  evaluateSharedMatch,
  findMatches,
  findSharedMatches,
  matchScore,
} from "../src/lib/matching";
import type { PublicCase } from "../src/lib/types";
const cases = seedData().cases;
test("pozná čtyři záměrné dvojice oběma směry", () => {
  for (const [a, b] of [
    [0, 1],
    [2, 3],
    [4, 5],
    [7, 6],
  ]) {
    assert.ok(
      findMatches(cases[a], cases).some((m) => m.item.id === cases[b].id),
    );
    assert.ok(
      findMatches(cases[b], cases).some((m) => m.item.id === cases[a].id),
    );
  }
});
test("nepáruje stejný typ, jiné kategorie a negativní příklady", () => {
  assert.equal(matchScore(cases[0], cases[2]), 0);
  assert.equal(matchScore(cases[0], cases[6]), 0);
  assert.ok(
    !findMatches(cases[8], cases).some((m) => m.item.id === cases[12].id),
  );
  assert.equal(findMatches(cases[10], cases).length, 0);
});
test("páruje nový záznam a ignoruje vyřešené, vzdálené a příliš staré nálezy", () => {
  const item = { ...cases[0], id: "new" };
  assert.ok(findMatches(item, cases).some((m) => m.item.id === cases[1].id));
  assert.equal(matchScore(item, { ...cases[1], status: "Vyřešeno" }), 0);
  assert.equal(matchScore(item, { ...cases[1], coordinates: [16, 49] }), 0);
  assert.equal(matchScore(item, { ...cases[1], date: "2000-01-01" }), 0);
});
test("vzdálenost v kilometrech a skóre v rozsahu 0–100", () => {
  assert.equal(distanceKm([14, 50], [14, 50]), 0);
  assert.ok(distanceKm(cases[0].coordinates, cases[1].coordinates) < 1);
  for (const a of cases)
    for (const b of cases) {
      const score = matchScore(a, b);
      assert.ok(score >= 0 && score <= 100);
    }
});

const lostReport = {
  ...cases[4],
  id: "test-lost",
  owner: "test-franta",
  date: "2026-11-29",
  radius: 250,
};
const foundReport = {
  ...lostReport,
  id: "test-found",
  owner: "test-honza",
  kind: "found",
} satisfies PublicCase;

test("rozliší generace AirPods Pro v obou režimech", () => {
  const lost = {
    ...lostReport,
    title: "Apple AirPods Pro 2. generace",
    description: "Bílá sluchátka v nabíjecím pouzdře.",
  };
  const found = {
    ...foundReport,
    title: "Apple AirPods Pro Gen 3",
    description: lost.description,
  };
  const sameGeneration = { ...found, title: "Apple AirPods Pro Gen 2" };

  assert.equal(findMatches(lost, [found]).length, 0);
  assert.equal(findSharedMatches(found, [lost]).length, 0);
  assert.equal(findMatches(lost, [sameGeneration]).length, 1);
  assert.ok(evaluateSharedMatch(lost, sameGeneration).strong);
});

test("odmítne jinou barvu batohu i se společným popisem doplňků", () => {
  const lost = {
    ...lostReport,
    category: "Batohy a tašky",
    title: "Černý turistický batoh Deuter Futura",
    description: "Batoh s modrým zipem a boční kapsou.",
  } satisfies PublicCase;
  const found = {
    ...foundReport,
    category: lost.category,
    title: "Červený turistický batoh Deuter Futura",
    description: lost.description,
  };
  const sameColor = { ...found, title: "Černý turistický batoh Deuter Futura" };
  assert.equal(findMatches(lost, [found]).length, 0);
  assert.equal(findSharedMatches(lost, [found]).length, 0);
  assert.equal(findSharedMatches(lost, [sameColor]).length, 1);
  assert.equal(
    findSharedMatches(
      {
        ...lost,
        title: "Turistický batoh Deuter Futura",
        description: "Černý batoh s kapsou.",
      },
      [
        {
          ...found,
          title: "Turistický batoh Deuter Futura",
          description: "Červený batoh s kapsou.",
        },
      ],
    ).length,
    0,
  );
});

test("odliší A52 od A53 a zachová možné shody telefonu bez modelu", () => {
  const lost = {
    ...lostReport,
    title: "Samsung Galaxy A52",
    description: "Černý telefon v průhledném krytu.",
  };
  const found = {
    ...foundReport,
    title: "Samsung Galaxy A52",
    description: lost.description,
  };
  const otherModel = { ...found, title: "Samsung Galaxy A53" };
  const noModel = { ...lost, title: "Telefon", description: "Černý telefon." };

  assert.equal(findMatches(lost, [otherModel]).length, 0);
  assert.equal(findSharedMatches(lost, [otherModel]).length, 0);
  const lostWithSpecs = { ...lost, title: "Samsung Galaxy A52 5G 128GB" };
  const foundWithSpecs = {
    ...otherModel,
    title: "Samsung Galaxy A53 5G 128GB",
  };
  assert.equal(findMatches(lostWithSpecs, [foundWithSpecs]).length, 0);
  assert.equal(findSharedMatches(lostWithSpecs, [foundWithSpecs]).length, 0);
  assert.equal(findMatches(lost, [found]).length, 1);
  assert.equal(findMatches(noModel, [found]).length, 1);
  const match = evaluateSharedMatch(lost, found);
  assert.ok(match.strong);
  assert.ok(match.reasons.includes("Společné označení modelu A52"));
  assert.ok(match.reasons.includes("Přibližné oblasti se překrývají"));
  const genericMatches = findSharedMatches(noModel, [found]);
  assert.equal(genericMatches.length, 1);
  assert.equal(genericMatches[0].strong, false);
});

test("nespojí čelenku a čepici na stejném místě", () => {
  const category = "Oblečení a doplňky";
  const lost = {
    ...lostReport,
    category,
    title: "Sportovní čelenka",
    description: "Elastický pásek do vlasů.",
  } satisfies PublicCase;
  const found = {
    ...foundReport,
    category,
    title: "Pletená čepice",
    description: "Vlněná čepice s bambulí.",
  } satisfies PublicCase;

  assert.equal(findMatches(lost, [found]).length, 0);
  assert.equal(findSharedMatches(lost, [found]).length, 0);
});
