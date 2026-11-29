import type { Kind, PublicCase } from "./types";

export interface Account {
  id: string;
  name: string;
}

export interface ReportInput {
  kind: Kind;
  title: string;
  category: PublicCase["category"];
  description: string;
  location: string;
  coordinates: [number, number];
  radius: number;
  date: string;
  detail: string;
  photo?: string;
}

export interface ReportEditor {
  item: PublicCase;
  detail: string;
}

export interface RequestView {
  id: string;
  foundId: string;
  lostId?: string;
  title: string;
  peer: string;
  role: "finder" | "claimant";
  status: "pending" | "accepted" | "declined" | "completed";
  answer?: string;
  hasChat: boolean;
  confirmed: boolean;
  peerConfirmed: boolean;
}

export interface ChatView {
  request: RequestView;
  messages: { id: number; mine: boolean; text: string; sentAt: string }[];
}

export interface MatchNotice {
  id: number;
  caseId: string;
  matchId: string;
  title: string;
  reasons: string[];
  read: boolean;
}

export interface SharedSnapshot {
  mode: "shared";
  account: Account | null;
  cases: PublicCase[];
  requests: RequestView[];
  notices: MatchNotice[];
}

export type SharedAction =
  | { action: "login"; username: string; password: string }
  | { action: "logout" }
  | { action: "report"; input: ReportInput; reportId?: string }
  | { action: "request"; foundId: string; lostId?: string; answer: string }
  | { action: "decide"; id: string; accept: boolean }
  | { action: "decline"; id: string }
  | { action: "message"; id: string; text: string }
  | { action: "confirm"; id: string }
  | { action: "read"; id: number };
