import assert from "node:assert/strict";
import test from "node:test";
import {
  openSharedRepository,
  WorkflowError,
} from "../src/lib/shared-repository";
import { parseReport } from "../src/lib/shared-server";
import { evaluateSharedMatch, possibleThreshold } from "../src/lib/matching";
import type { ReportInput } from "../src/lib/shared-types";

const foundFields: ReportInput = {
  kind: "found",
  title: "Samsung Galaxy A52",
  category: "Elektronika",
  description:
    "Černý Samsung Galaxy A52 v průhledném krytu s poškrábaným rohem.",
  date: "2025-01-16",
  location: "Anděl, Praha 5",
  coordinates: [14.404, 50.071],
  radius: 250,
  detail: "Uvnitř krytu je modrá samolepka.",
};
const lostFields: ReportInput = {
  ...foundFields,
  kind: "lost",
  date: "2025-01-15",
  coordinates: [14.406, 50.072],
  detail: "",
};
const honza = { id: "honza", name: "Honza" };
const franta = { id: "franta", name: "Franta" };
const status = (
  repository: ReturnType<typeof openSharedRepository>,
  id: string,
) => repository.snapshot(null).cases.find((item) => item.id === id)?.status;
const errorStatus = (code: number) => (error: unknown) =>
  error instanceof WorkflowError && error.status === code;

test("úprava hlášení zachová fotografii, zpřístupní novou verzi nebo ji odebere", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const first =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWHsAAAAASUVORK5CYII=";
  const replacement =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==";
  const item = repository.saveReport(
    honza.id,
    parseReport({ ...foundFields, photo: first }),
  );
  assert.equal(repository.getPhoto(item.id), first);
  assert.equal(
    repository.saveReport(honza.id, foundFields, item.id).photo,
    item.photo,
  );
  const edited = repository.saveReport(
    honza.id,
    parseReport({ ...foundFields, photo: replacement }),
    item.id,
  );
  assert.notEqual(edited.photo, item.photo);
  assert.equal(repository.snapshot(null).cases[0].photo, edited.photo);
  assert.equal(repository.getPhoto(item.id), replacement);
  assert.equal(
    repository.saveReport(honza.id, { ...foundFields, photo: "" }, item.id)
      .photo,
    undefined,
  );
  assert.equal(repository.getPhoto(item.id), null);
});

test("párování najde shodu v obou směrech a vysvětlí model, oblast a datum", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const a = repository.saveReport(honza.id, foundFields);
  const b = repository.saveReport(franta.id, lostFields);
  const match = evaluateSharedMatch(a, b);
  assert.equal(match.strong, true);
  assert.deepEqual(evaluateSharedMatch(b, a), match);
  assert.ok(match.reasons.includes("Společné označení modelu A52"));
  assert.ok(match.reasons.includes("Přibližné oblasti se překrývají"));
  assert.ok(match.reasons.includes("Nález krátce po ztrátě"));
  assert.equal(
    evaluateSharedMatch(a, { ...b, title: "Samsung Galaxy A53" }).score,
    0,
  );
  assert.equal(
    evaluateSharedMatch(
      { ...a, title: "Apple iPhone 13" },
      { ...b, title: "Apple iPhone 16" },
    ).score,
    0,
  );
  assert.equal(evaluateSharedMatch(a, { ...b, owner: a.owner }).score, 0);
  assert.equal(evaluateSharedMatch(a, { ...b, date: "2024-01-16" }).score, 0);
  const generic = {
    title: "Černý batoh",
    description: "Černý batoh s kapsou.",
    category: "Batohy a tašky",
  } as const;
  const weak = evaluateSharedMatch({ ...a, ...generic }, { ...b, ...generic });
  assert.ok(weak.score >= possibleThreshold);
  assert.equal(weak.strong, false);
  assert.equal(evaluateSharedMatch(a, { ...b, status: "Vyřešeno" }).score, 0);
});

test("server povoluje jen oblast v Praze, zaokrouhlí souřadnice a ověří vstupy", () => {
  assert.deepEqual(
    parseReport({ ...foundFields, coordinates: [14.404212, 50.071312] })
      .coordinates,
    [14.404, 50.071],
  );
  assert.throws(
    () => parseReport({ ...foundFields, coordinates: [14.29, 49.955] }),
    errorStatus(422),
  );
  assert.throws(
    () => parseReport({ ...foundFields, coordinates: [16.61, 49.19] }),
    errorStatus(422),
  );
  assert.throws(
    () => parseReport({ ...foundFields, radius: 150 }),
    errorStatus(422),
  );
  assert.throws(
    () => parseReport({ ...foundFields, date: "2025-02-31" }),
    errorStatus(422),
  );
  assert.throws(
    () => parseReport({ ...foundFields, detail: "" }),
    errorStatus(422),
  );
  assert.throws(
    () => parseReport({ ...foundFields, photo: "data:image/png;base64,YWJj" }),
    errorStatus(422),
  );
});

test("veřejný popis lze uložit krátký i dlouhý, ale musí mít obsah", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const shortDescription = "ČERNÝ";
  const longDescription = "Černý telefon s průhledným krytem. ".repeat(40).trim();
  for (const description of [shortDescription, longDescription]) {
    const input = parseReport({ ...foundFields, description });
    assert.equal(repository.saveReport(honza.id, input).description, description);
  }
  assert.throws(
    () => parseReport({ ...foundFields, description: "   " }),
    errorStatus(422),
  );
});

test("dva účty dostanou jednu shodu, konverzaci a uzavření po druhém potvrzení", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const found = repository.saveReport(honza.id, foundFields);
  const lost = repository.saveReport(franta.id, lostFields);
  assert.equal(repository.snapshot(honza).notices.length, 1);
  assert.equal(repository.snapshot(franta).notices.length, 1);
  const noticeId = repository.snapshot(franta).notices[0].id;
  repository.markRead(honza.id, noticeId);
  assert.equal(repository.snapshot(franta).notices[0].read, false);
  repository.markRead(franta.id, noticeId);
  repository.saveReport(
    franta.id,
    { ...lostFields, description: lostFields.description + " Na Andělu." },
    lost.id,
  );
  assert.equal(repository.snapshot(franta).notices.length, 1);
  assert.equal(repository.snapshot(franta).notices[0].read, true);
  assert.equal(repository.snapshot(null).notices.length, 0);
  assert.ok(
    !JSON.stringify(repository.snapshot(null)).includes(foundFields.detail),
  );
  assert.throws(
    () => repository.getEditor(franta.id, found.id),
    errorStatus(404),
  );
  assert.throws(
    () => repository.saveReport(franta.id, foundFields, found.id),
    errorStatus(404),
  );
  assert.equal(
    repository.getEditor(honza.id, found.id).detail,
    foundFields.detail,
  );

  const answer = "Pod krytem je modrá samolepka.";
  const id = repository.requestClaim(franta.id, found.id, lost.id, answer);
  assert.equal(
    repository.requestClaim(franta.id, found.id, lost.id, answer),
    id,
  );
  assert.equal(repository.snapshot(honza).requests[0].answer, answer);
  assert.equal(repository.snapshot(franta).requests[0].answer, undefined);
  assert.throws(() => repository.decide(franta.id, id, true), errorStatus(404));
  assert.throws(() => repository.getChat(franta.id, id), errorStatus(404));
  repository.decide(honza.id, id, true);
  repository.decide(honza.id, id, true);
  repository.sendMessage(honza.id, id, "Předání můžeme vyzkoušet po škole.");
  repository.sendMessage(franta.id, id, "Platí.");
  assert.deepEqual(
    repository.getChat(franta.id, id).messages.map((message) => message.mine),
    [false, true],
  );
  assert.throws(() => repository.getChat("petr", id), errorStatus(404));
  assert.throws(
    () => repository.sendMessage("petr", id, "Cizí zpráva"),
    errorStatus(404),
  );
  repository.confirm(honza.id, id);
  repository.confirm(honza.id, id);
  assert.equal(repository.getChat(franta.id, id).request.peerConfirmed, true);
  assert.equal(status(repository, lost.id), "Aktivní");
  repository.confirm(franta.id, id);
  repository.confirm(franta.id, id);
  assert.equal(status(repository, lost.id), "Vyřešeno");
  assert.equal(status(repository, found.id), "Vyřešeno");
  assert.equal(repository.getChat(franta.id, id).request.status, "completed");
  assert.equal(repository.getChat(honza.id, id).messages.length, 2);
});

test("zamítnutí uzavře jen jedno propojení a dokončení atomicky vyřeší zbývající kandidáty", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const found = repository.saveReport(honza.id, foundFields);
  const frantaLost = repository.saveReport(franta.id, lostFields);
  const petrLost = repository.saveReport("petr", lostFields);
  const evaLost = repository.saveReport("eva", lostFields);
  const frantaRequest = repository.requestClaim(
    franta.id,
    found.id,
    frantaLost.id,
    "",
  );
  const petrRequest = repository.requestClaim(
    "petr",
    found.id,
    petrLost.id,
    "",
  );
  const evaRequest = repository.requestClaim("eva", found.id, evaLost.id, "");
  repository.decide(honza.id, frantaRequest, false);
  assert.equal(status(repository, found.id), "Aktivní");
  assert.equal(status(repository, frantaLost.id), "Aktivní");
  assert.equal(repository.snapshot(franta).notices.length, 0);
  repository.decide(honza.id, petrRequest, true);
  repository.decide(honza.id, evaRequest, true);
  repository.confirm(honza.id, evaRequest);
  repository.confirm("petr", petrRequest);
  repository.confirm(honza.id, petrRequest);
  assert.equal(
    repository.getChat("petr", petrRequest).request.status,
    "completed",
  );
  assert.equal(
    repository.getChat("eva", evaRequest).request.status,
    "declined",
  );
  assert.throws(() => repository.confirm("eva", evaRequest), errorStatus(409));
  assert.equal(status(repository, evaLost.id), "Aktivní");
  assert.equal(status(repository, frantaLost.id), "Aktivní");
});

test("přihlášení vydává samostatné relace a odhlášení ruší jen zvolenou relaci", (t) => {
  const repository = openSharedRepository(":memory:");
  t.after(() => repository.close());
  const first = repository.createSession(franta.id);
  const second = repository.createSession(honza.id);
  assert.notEqual(first, second);
  assert.deepEqual(repository.getAccount(first), franta);
  assert.deepEqual(repository.getAccount(second), honza);
  repository.revokeSession(first);
  assert.equal(repository.getAccount(first), null);
  assert.deepEqual(repository.getAccount(second), honza);
});
