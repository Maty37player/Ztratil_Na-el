import { DemoData, categories } from "./types";
import { seedData } from "./seed";
const KEY = "ztratil-nasel:v1";
export interface CaseRepository {
  load(): DemoData;
  save(data: DemoData): void;
  reset(): DemoData;
}
function isData(value: unknown): value is DemoData {
  if (!value || typeof value !== "object") return false;
  const d = value as DemoData;
  return (
    d.version === 1 &&
    Array.isArray(d.cases) &&
    Array.isArray(d.claims) &&
    Array.isArray(d.privateDetails) &&
    d.cases.every(
      (c) =>
        typeof c.id === "string" &&
        typeof c.title === "string" &&
        typeof c.description === "string" &&
        typeof c.location === "string" &&
        typeof c.owner === "string" &&
        ["lost", "found"].includes(c.kind) &&
        categories.includes(c.category) &&
        ["Aktivní", "Možná shoda", "Čeká na ověření", "Vyřešeno"].includes(
          c.status,
        ) &&
        Array.isArray(c.coordinates) &&
        c.coordinates.length === 2 &&
        c.coordinates.every(Number.isFinite) &&
        /^\d{4}-\d{2}-\d{2}$/.test(c.date) &&
        Number.isFinite(Date.parse(c.date)),
    ) &&
    d.privateDetails.every(
      (p) => typeof p.caseId === "string" && typeof p.verification === "string",
    ) &&
    d.claims.every(
      (c) =>
        typeof c.id === "string" &&
        typeof c.caseId === "string" &&
        typeof c.answer === "string" &&
        ["pending", "accepted", "rejected"].includes(c.status),
    )
  );
}
export const repository: CaseRepository = {
  load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const data = seedData();
      this.save(data);
      return data;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isData(parsed))
      throw new Error("Uložená demo data nelze přečíst. Obnovte původní data.");
    return parsed;
  },
  save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  reset() {
    const data = seedData();
    this.save(data);
    return data;
  },
};
