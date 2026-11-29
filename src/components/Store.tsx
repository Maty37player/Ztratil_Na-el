"use client";
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
  ReactNode,
} from "react";
import { DemoData, PublicCase } from "@/lib/types";
import { repository, sharedClient } from "@/lib/repository";
import { createClaim, decideClaim } from "@/lib/claims";
import type { SharedAction, SharedSnapshot } from "@/lib/shared-types";
type Store = {
  data: DemoData;
  ready: boolean;
  error: string;
  mode: "loading" | "demo" | "shared";
  shared: SharedSnapshot | null;
  refresh: () => Promise<void>;
  perform: <T = { ok: boolean }>(action: SharedAction) => Promise<T>;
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
    [error, setError] = useState(""),
    [mode, setMode] = useState<Store["mode"]>("loading"),
    [shared, setShared] = useState<SharedSnapshot | null>(null);
  const latest = useRef(0);
  const demoLoaded = useRef(false);
  const refresh = useCallback(async () => {
    const sequence = ++latest.current;
    try {
      const next = await sharedClient.snapshot();
      if (sequence !== latest.current) return;
      setMode(next.mode);
      if (next.mode === "shared") {
        setShared((previous) => {
          if (!previous) return next;
          // Keep displayed cases and their map markers stable between polls.
          const cases =
            JSON.stringify(previous.cases) === JSON.stringify(next.cases)
              ? previous.cases
              : next.cases;
          return { ...next, cases };
        });
        setError("");
      } else {
        setShared(null);
        if (!demoLoaded.current) {
          demoLoaded.current = true;
          setData(repository.load());
          setError("");
        }
      }
    } catch (e) {
      if (sequence !== latest.current) return;
      setError(
        e instanceof Error ? e.message : "Úložiště prohlížeče není dostupné.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const retry = () => {
      if (mode !== "demo") void refresh();
    };
    const timer = window.setInterval(retry, 3500);
    window.addEventListener("focus", retry);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener("focus", retry);
    };
  }, [mode, refresh]);

  const perform: Store["perform"] = async <T,>(action: SharedAction) => {
    const result = await sharedClient.mutate<T>(action);
    await refresh();
    return result;
  };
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
      value={{
        data: shared ? { ...empty, cases: shared.cases } : data,
        ready,
        error,
        mode,
        shared,
        refresh,
        perform,
        add,
        claim,
        decide,
        status,
        reset,
      }}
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
