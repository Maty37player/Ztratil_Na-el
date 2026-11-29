import { createHash, timingSafeEqual } from "node:crypto";
import { resolve } from "node:path";
import { approximatePraguePoint, areaSizes } from "./prague";
import { openSharedRepository, WorkflowError } from "./shared-repository";
import { categories, today } from "./types";
import type { ReportInput } from "./shared-types";

let repository: ReturnType<typeof openSharedRepository> | undefined;
export const sharedEnabled = () =>
  Boolean(process.env.ZN_FRANTA_PASSWORD || process.env.ZN_HONZA_PASSWORD);

export function sharedRepository() {
  repository ??= openSharedRepository(
    resolve(process.env.ZN_DATABASE_PATH || ".data/ztratil-nasel.sqlite"),
  );
  return repository;
}

export function signIn(username: string, password: string) {
  const franta = process.env.ZN_FRANTA_PASSWORD;
  const honza = process.env.ZN_HONZA_PASSWORD;
  if (
    !franta ||
    !honza ||
    franta.length < 16 ||
    honza.length < 16 ||
    franta === honza
  )
    throw new WorkflowError(
      503,
      "Testovací účty nejsou správně nastavené. Zkontrolujte konfiguraci serveru.",
    );
  const name = username.trim().toLowerCase();
  const subject = name === "franta" || name === "honza" ? name : "unknown";
  const repository = sharedRepository();
  if (!repository.checkLoginAttempt(subject))
    throw new WorkflowError(
      429,
      "Příliš mnoho pokusů. Zkuste to za několik minut.",
    );

  const expected = subject === "franta" ? franta : honza;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  const matches = timingSafeEqual(digest(password), digest(expected));
  if (!matches || subject === "unknown")
    throw new WorkflowError(401, "Přihlašovací jméno nebo heslo nesouhlasí.");
  return repository.createSession(subject);
}

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new WorkflowError(422, "Zadaná data mají neplatný formát.");
  return value as Record<string, unknown>;
}

export function field(
  value: unknown,
  label: string,
  minimum: number,
  maximum = Infinity,
) {
  const result = typeof value === "string" ? value.trim() : "";
  if (
    typeof value !== "string" ||
    result.length < minimum ||
    result.length > maximum
  )
    throw new WorkflowError(422, `${label} má neplatnou délku.`);
  return result;
}

export function reportId(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value))
    throw new WorkflowError(
      422,
      "Hlášení nebo žádost má neplatný identifikátor.",
    );
  return value;
}

export function decodePhoto(photo: string) {
  const image =
    /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
      photo,
    );
  if (!image || image[2].length > 2_000_000) return null;
  const bytes = Buffer.from(image[2], "base64");
  if (
    !bytes.length ||
    bytes.length > 1_500_000 ||
    bytes.toString("base64") !== image[2]
  )
    return null;
  const mime = image[1];
  const valid =
    mime === "image/jpeg"
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : mime === "image/png"
        ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
        : bytes.subarray(0, 4).toString() === "RIFF" &&
          bytes.subarray(8, 12).toString() === "WEBP";
  return valid ? { bytes, mime } : null;
}

export function parseReport(value: unknown): ReportInput {
  const input = object(value);
  if (input.kind !== "lost" && input.kind !== "found")
    throw new WorkflowError(422, "Vyberte ztrátu nebo nález.");
  const category = categories.find((entry) => entry === input.category);
  if (!category) throw new WorkflowError(422, "Vyberte platnou kategorii.");
  const date = field(input.date, "Datum události", 10, 10);
  const time = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(+time) ||
    time.toISOString().slice(0, 10) !== date ||
    date > today()
  )
    throw new WorkflowError(
      422,
      "Vyberte platné datum, které není v budoucnu.",
    );
  const point = input.coordinates;
  const coordinates =
    Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
      ? approximatePraguePoint([point[0], point[1]])
      : undefined;
  if (!coordinates)
    throw new WorkflowError(
      422,
      "Vyberte oblast na území hlavního města Prahy.",
    );
  const radius = areaSizes.find((entry) => entry === input.radius);
  if (!radius) throw new WorkflowError(422, "Vyberte velikost oblasti.");
  const photo = input.photo;
  if (
    photo !== undefined &&
    (typeof photo !== "string" || (photo !== "" && !decodePhoto(photo)))
  )
    throw new WorkflowError(
      422,
      "Vyberte fotografii JPG, PNG nebo WebP do 1,5 MB.",
    );
  return {
    kind: input.kind,
    category,
    date,
    coordinates,
    radius,
    photo,
    title: field(input.title, "Název", 3, 100),
    description: field(input.description, "Veřejný popis", 1),
    location: field(input.location, "Lokalita", 3, 100),
    detail:
      input.kind === "found"
        ? field(input.detail, "Neveřejný detail", 5, 500)
        : "",
  };
}
