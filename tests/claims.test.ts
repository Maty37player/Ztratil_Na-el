import { test } from "node:test";
import assert from "node:assert/strict";
import { seedData } from "../src/lib/seed";
import { createClaim, decideClaim } from "../src/lib/claims";
test("žádost propojí výslovně vybranou ztrátu a potvrzení uzavře oba případy", () => {
  const data = seedData();
  const next = createClaim(
    data,
    "seed-1",
    "Fiktivní zelený zápisník",
    "seed-0",
  )!;
  assert.equal(
    next.cases.find((c) => c.id === "seed-0")!.status,
    "Čeká na ověření",
  );
  assert.equal(
    next.cases.find((c) => c.id === "seed-1")!.status,
    "Čeká na ověření",
  );
  const accepted = decideClaim(next, next.claims[0].id, true)!;
  assert.equal(accepted.claims[0].status, "accepted");
  assert.equal(
    accepted.cases.find((c) => c.id === "seed-0")!.status,
    "Vyřešeno",
  );
  assert.equal(
    accepted.cases.find((c) => c.id === "seed-1")!.status,
    "Vyřešeno",
  );
  assert.equal(decideClaim(accepted, accepted.claims[0].id, false), null);
  assert.equal(data.claims.length, 0);
});
test("zamítnutí znovu aktivuje případy a umožní novou žádost", () => {
  const next = createClaim(
    seedData(),
    "seed-1",
    "Testovací odpověď",
    "seed-0",
  )!;
  const rejected = decideClaim(next, next.claims[0].id, false)!;
  assert.equal(rejected.claims[0].status, "rejected");
  assert.equal(
    rejected.cases.find((c) => c.id === "seed-0")!.status,
    "Aktivní",
  );
  assert.ok(createClaim(rejected, "seed-1", "Jiný smyšlený detail", "seed-0"));
});
test("odmítne duplicitní žádost, neplatné propojení a krátkou odpověď", () => {
  const data = seedData();
  const next = createClaim(data, "seed-1", "Smyšlený detail", "seed-0")!;
  assert.equal(createClaim(next, "seed-1", "Smyšlený detail", "seed-0"), null);
  assert.equal(createClaim(data, "seed-1", "Smyšlený detail", "seed-2"), null);
  assert.equal(createClaim(data, "seed-1", "x"), null);
  assert.equal(createClaim(data, "seed-0", "Smyšlený detail"), null);
});
