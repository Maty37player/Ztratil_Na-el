export const categories = [
  "Batohy a tašky",
  "Klíče",
  "Elektronika",
  "Peněženky",
  "Oblečení a doplňky",
  "Ostatní",
] as const;
export type Category = (typeof categories)[number];
export type Kind = "lost" | "found";
export type Status = "Aktivní" | "Možná shoda" | "Čeká na ověření" | "Vyřešeno";
export interface PublicCase {
  id: string;
  kind: Kind;
  title: string;
  category: Category;
  description: string;
  location: string;
  coordinates: [number, number];
  date: string;
  photo?: string;
  owner: string;
  status: Status;
}
export interface PrivateDetail {
  caseId: string;
  verification: string;
}
export interface Claim {
  id: string;
  caseId: string;
  lostCaseId?: string;
  answer: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}
export interface DemoData {
  version: 1;
  cases: PublicCase[];
  privateDetails: PrivateDetail[];
  claims: Claim[];
}
export const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "long" }).format(
    new Date(date + "T12:00:00"),
  );
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
