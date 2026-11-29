import { DemoData, categories } from "./types";
import { seedData } from "./seed";
import { isSharedTabId, sharedTabHeader } from "./shared-tab";
import type {
  ChatView,
  ReportEditor,
  SharedAction,
  SharedSnapshot,
} from "./shared-types";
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

const sharedTabKey = "ztratil-nasel:tab";
let sharedTabId: Promise<string> | undefined;

function newSharedTabId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function identifySharedTab() {
  let previous: string | null = null;
  try {
    previous = sessionStorage.getItem(sharedTabKey);
  } catch {
    // The tab can still sign in until its next reload.
  }
  let tabId = isSharedTabId(previous) ? previous : newSharedTabId();

  if (typeof BroadcastChannel === "function") {
    const channel = new BroadcastChannel(sharedTabKey);
    let onOccupied: (() => void) | undefined;
    channel.onmessage = ({ data }) => {
      if (data?.tabId !== tabId) return;
      if (data.type === "probe")
        channel.postMessage({ type: "occupied", tabId });
      if (data.type === "occupied") onOccupied?.();
    };
    if (isSharedTabId(previous)) {
      // Duplicating a tab can copy sessionStorage. Keep the original login isolated.
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          onOccupied = undefined;
          resolve();
        }, 150);
        onOccupied = () => {
          window.clearTimeout(timer);
          onOccupied = undefined;
          tabId = newSharedTabId();
          resolve();
        };
        channel.postMessage({ type: "probe", tabId });
      });
    }
  }

  try {
    sessionStorage.setItem(sharedTabKey, tabId);
  } catch {
    // The in-memory identifier still isolates requests from this page.
  }
  return tabId;
}

async function sharedFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  const tabId = await (sharedTabId ??= identifySharedTab());
  headers.set(sharedTabHeader, tabId);
  const response = await fetch(`/api/ztratil${path}`, {
    cache: "no-store",
    ...options,
    headers,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload === null) {
    const message = payload?.error;
    throw new Error(
      typeof message === "string"
        ? message
        : "Připojení ke sdílenému úložišti se nezdařilo.",
    );
  }
  return payload as T;
}

export const sharedClient = {
  snapshot: () => sharedFetch<SharedSnapshot | { mode: "demo" }>(""),
  edit: (id: string) =>
    sharedFetch<ReportEditor>(`?edit=${encodeURIComponent(id)}`),
  chat: (id: string) =>
    sharedFetch<ChatView>(`?chat=${encodeURIComponent(id)}`),
  mutate<T>(action: SharedAction) {
    return sharedFetch<T>("", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    });
  },
};
