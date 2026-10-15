import { test } from "node:test";
import assert from "node:assert/strict";
import { seedData } from "../src/lib/seed";
import { findMatches, matchScore, distanceKm } from "../src/lib/matching";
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
