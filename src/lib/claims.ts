import { Claim, DemoData } from "./types";
import { findMatches } from "./matching";
export function createClaim(
  data: DemoData,
  caseId: string,
  answer: string,
  lostCaseId?: string,
): DemoData | null {
  const found = data.cases.find((c) => c.id === caseId);
  if (
    !found ||
    found.kind !== "found" ||
    found.status === "Vyřešeno" ||
    answer.trim().length < 5 ||
    data.claims.some(
      (c) =>
        c.status === "pending" &&
        (c.caseId === caseId || (lostCaseId && c.lostCaseId === lostCaseId)),
    )
  )
    return null;
  if (
    lostCaseId &&
    !findMatches(found, data.cases).some(
      (m) =>
        m.item.id === lostCaseId &&
        m.item.owner === "demo-user" &&
        m.item.kind === "lost",
    )
  )
    return null;
  const claim: Claim = {
    id: crypto.randomUUID(),
    caseId,
    lostCaseId,
    answer: answer.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  return {
    ...data,
    claims: [claim, ...data.claims],
    cases: data.cases.map((c) =>
      c.id === caseId || c.id === lostCaseId
        ? { ...c, status: "Čeká na ověření" }
        : c,
    ),
  };
}
export function decideClaim(
  data: DemoData,
  id: string,
  accepted: boolean,
): DemoData | null {
  const claim = data.claims.find((c) => c.id === id);
  if (!claim || claim.status !== "pending") return null;
  return {
    ...data,
    claims: data.claims.map((c) =>
      c.id === id ? { ...c, status: accepted ? "accepted" : "rejected" } : c,
    ),
    cases: data.cases.map((c) =>
      c.id === claim.caseId || c.id === claim.lostCaseId
        ? { ...c, status: accepted ? "Vyřešeno" : "Aktivní" }
        : c,
    ),
  };
}
