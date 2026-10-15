"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { DemoData, PublicCase } from "@/lib/types";
import { repository } from "@/lib/repository";
import { createClaim, decideClaim } from "@/lib/claims";
type Store = {
  data: DemoData;
  ready: boolean;
  error: string;
  add: (item: PublicCase, detail: string) => boolean;
  claim: (caseId: string, answer: string, lostCaseId?: string) => boolean;
  decide: (id: string, accepted: boolean) => boolean;
  status: (id: string, status: PublicCase["status"]) => boolean;
  reset: () => void;
};
const Context = createContext<Store | null>(null);
const empty: DemoData = {
  version: 1,
  cases: [],
  claims: [],
  privateDetails: [],
};
export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(empty),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    try {
      // Browser-only storage is read once after hydration; never during server rendering.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setData(repository.load());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Úložiště prohlížeče není dostupné.",
      );
    }
    setReady(true);
  }, []);
  const commit = (next: DemoData) => {
    try {
      repository.save(next);
      setData(next);
      setError("");
      return true;
    } catch {
      setError(
        "Data se nepodařilo uložit. Úložiště může být plné nebo blokované; změna nebyla provedena.",
      );
      return false;
    }
  };
  const add: Store["add"] = (item, detail) =>
    commit({
      ...data,
      cases: [item, ...data.cases],
      privateDetails: detail
        ? [...data.privateDetails, { caseId: item.id, verification: detail }]
        : data.privateDetails,
    });
  const claim: Store["claim"] = (caseId, answer, lostCaseId) => {
    const next = createClaim(data, caseId, answer, lostCaseId);
    return next ? commit(next) : false;
  };
  const decide: Store["decide"] = (id, accepted) => {
    const next = decideClaim(data, id, accepted);
    return next ? commit(next) : false;
  };
  const status: Store["status"] = (id, status) =>
    commit({
      ...data,
      cases: data.cases.map((c) => (c.id === id ? { ...c, status } : c)),
    });
  const reset = () => {
    try {
      setData(repository.reset());
      setError("");
    } catch {
      setError("Obnovení dat se nezdařilo. Povolte úložiště prohlížeče.");
    }
  };
  return (
    <Context.Provider
      value={{ data, ready, error, add, claim, decide, status, reset }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error("Chybí StoreProvider");
  return value;
}
