import { randomBytes, randomUUID, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { evaluateSharedMatch, findSharedMatches } from "./matching";
import type {
  Account,
  ChatView,
  MatchNotice,
  ReportEditor,
  ReportInput,
  RequestView,
  SharedSnapshot,
} from "./shared-types";
import type { PublicCase } from "./types";

export class WorkflowError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type ReportFields = Pick<
  PublicCase,
  | "title"
  | "category"
  | "description"
  | "location"
  | "coordinates"
  | "radius"
  | "date"
>;
type ReportRow = {
  id: string;
  owner: string;
  kind: PublicCase["kind"];
  status: PublicCase["status"];
  payload: string;
  has_photo: number;
};
type RequestRow = {
  id: string;
  found_id: string;
  lost_id: string;
  finder: string;
  claimant: string;
  answer: string;
  status: RequestView["status"];
  accepted_at: string | null;
  finder_confirmed: string | null;
  claimant_confirmed: string | null;
};

export const sessionLifetime = 7 * 24 * 60 * 60;
const now = () => new Date().toISOString();
const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const accountName = (id: string) =>
  id === "franta" ? "Franta" : id === "honza" ? "Honza" : id;
const notFound = () => new WorkflowError(404, "Tento záznam není dostupný.");

function publicReport(row: ReportRow): PublicCase {
  const { photoVersion, ...fields } = JSON.parse(
    row.payload,
  ) as ReportFields & {
    photoVersion?: string;
  };
  return {
    ...fields,
    id: row.id,
    owner: row.owner,
    kind: row.kind,
    status: row.status,
    photo: row.has_photo
      ? `/api/fotografie/${row.id}${photoVersion ? `?v=${photoVersion}` : ""}`
      : undefined,
  };
}

export function openSharedRepository(filename: string) {
  const sqlite = process.getBuiltinModule?.("node:sqlite") as
    typeof import("node:sqlite") | undefined;
  if (!sqlite)
    throw new WorkflowError(
      503,
      "Sdílený režim vyžaduje Node.js 22.13 nebo novější.",
    );
  if (filename !== ":memory:")
    mkdirSync(dirname(filename), { recursive: true });
  const db = new sqlite.DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL,
      status TEXT NOT NULL, payload TEXT NOT NULL, detail TEXT NOT NULL,
      photo TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, found_id TEXT NOT NULL REFERENCES reports(id),
      lost_id TEXT NOT NULL DEFAULT '', finder TEXT NOT NULL, claimant TEXT NOT NULL,
      answer TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
      accepted_at TEXT, finder_confirmed TEXT, claimant_confirmed TEXT,
      UNIQUE(found_id, claimant, lost_id)
    );
    CREATE INDEX IF NOT EXISTS requests_finder ON requests(finder);
    CREATE INDEX IF NOT EXISTS requests_claimant ON requests(claimant);
    CREATE INDEX IF NOT EXISTS requests_lost ON requests(lost_id);
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id),
      sender TEXT NOT NULL, body TEXT NOT NULL, sent_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS messages_request ON messages(request_id, id);
    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY, recipient TEXT NOT NULL, case_id TEXT NOT NULL REFERENCES reports(id),
      match_id TEXT NOT NULL REFERENCES reports(id), read INTEGER NOT NULL DEFAULT 0,
      UNIQUE(recipient, case_id, match_id)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_attempts (
      subject TEXT PRIMARY KEY, attempts INTEGER NOT NULL, retry_after INTEGER NOT NULL
    );
  `);

  function transaction<T>(run: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = run();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const allReports = () =>
    (
      db
        .prepare(
          "SELECT id, owner, kind, status, payload, photo IS NOT NULL AS has_photo FROM reports ORDER BY created_at DESC, id",
        )
        .all() as ReportRow[]
    ).map(publicReport);
  const report = (id: string) =>
    db
      .prepare(
        "SELECT *, photo IS NOT NULL AS has_photo FROM reports WHERE id = ?",
      )
      .get(id) as
      (ReportRow & { detail: string; photo: string | null }) | undefined;
  const requestsFor = (id: string) =>
    db
      .prepare(
        "SELECT * FROM requests WHERE finder = ? OR claimant = ? ORDER BY created_at DESC, id",
      )
      .all(id, id) as RequestRow[];

  function memberRequest(actor: string, id: string) {
    const row = db
      .prepare(
        "SELECT * FROM requests WHERE id = ? AND (finder = ? OR claimant = ?)",
      )
      .get(id, actor, actor) as RequestRow | undefined;
    if (!row) throw notFound();
    return row;
  }

  function asRequest(
    row: RequestRow,
    actor: string,
    title: string,
  ): RequestView {
    const finder = row.finder === actor;
    return {
      id: row.id,
      foundId: row.found_id,
      lostId: row.lost_id || undefined,
      title,
      peer: accountName(finder ? row.claimant : row.finder),
      role: finder ? "finder" : "claimant",
      status: row.status,
      ...(finder && row.answer ? { answer: row.answer } : {}),
      hasChat: row.accepted_at !== null,
      confirmed: Boolean(
        finder ? row.finder_confirmed : row.claimant_confirmed,
      ),
      peerConfirmed: Boolean(
        finder ? row.claimant_confirmed : row.finder_confirmed,
      ),
    };
  }

  return {
    close: () => db.close(),
    checkLoginAttempt(subject: string) {
      return transaction(() => {
        const time = Date.now();
        const attempt = db
          .prepare(
            "SELECT attempts, retry_after FROM login_attempts WHERE subject = ?",
          )
          .get(subject) as
          { attempts: number; retry_after: number } | undefined;
        if (attempt && attempt.retry_after > time && attempt.attempts >= 10)
          return false;
        if (attempt && attempt.retry_after > time) {
          db.prepare(
            "UPDATE login_attempts SET attempts = attempts + 1 WHERE subject = ?",
          ).run(subject);
        } else {
          db.prepare("DELETE FROM login_attempts WHERE retry_after <= ?").run(
            time,
          );
          db.prepare("INSERT INTO login_attempts VALUES (?, 1, ?)").run(
            subject,
            time + 300_000,
          );
        }
        return true;
      });
    },
    createSession(actor: string) {
      const token = randomBytes(32).toString("base64url");
      transaction(() => {
        db.prepare("DELETE FROM login_attempts WHERE subject = ?").run(actor);
        db.prepare("DELETE FROM sessions WHERE expires < ?").run(Date.now());
        db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(
          sha256(token),
          actor,
          Date.now() + sessionLifetime * 1000,
        );
      });
      return token;
    },
    revokeSession(token: string) {
      db.prepare("DELETE FROM sessions WHERE hash = ?").run(sha256(token));
    },
    getAccount(token?: string): Account | null {
      if (!token) return null;
      const session = db
        .prepare("SELECT account FROM sessions WHERE hash = ? AND expires > ?")
        .get(sha256(token), Date.now()) as { account: string } | undefined;
      return session
        ? { id: session.account, name: accountName(session.account) }
        : null;
    },
    snapshot(account: Account | null): SharedSnapshot {
      const cases = allReports();
      const byId = new Map(cases.map((item) => [item.id, item]));
      const requests = account
        ? requestsFor(account.id).map((row) =>
            asRequest(
              row,
              account.id,
              byId.get(row.found_id)?.title ?? "Nález",
            ),
          )
        : [];
      const rows = account
        ? (db
            .prepare(
              "SELECT id, case_id, match_id, read FROM notices WHERE recipient = ? ORDER BY id DESC",
            )
            .all(account.id) as {
            id: number;
            case_id: string;
            match_id: string;
            read: number;
          }[])
        : [];
      const notices = rows.flatMap((row): MatchNotice[] => {
        const item = byId.get(row.case_id),
          other = byId.get(row.match_id);
        if (
          !item ||
          !other ||
          requests.some(
            (request) =>
              request.status === "declined" &&
              request.foundId ===
                (item.kind === "found" ? item.id : other.id) &&
              request.lostId === (item.kind === "lost" ? item.id : other.id),
          )
        )
          return [];
        const result = evaluateSharedMatch(item, other);
        return result.strong
          ? [
              {
                id: row.id,
                caseId: item.id,
                matchId: other.id,
                title: other.title,
                reasons: result.reasons,
                read: Boolean(row.read),
              },
            ]
          : [];
      });
      return { mode: "shared", account, cases, requests, notices };
    },
    markRead(actor: string, id: number) {
      db.prepare(
        "UPDATE notices SET read = 1 WHERE id = ? AND recipient = ?",
      ).run(id, actor);
    },
    getPhoto(id: string) {
      return (
        (
          db.prepare("SELECT photo FROM reports WHERE id = ?").get(id) as
            { photo: string | null } | undefined
        )?.photo ?? null
      );
    },
    getEditor(actor: string, id: string): ReportEditor {
      const row = report(id);
      if (row?.owner !== actor) throw notFound();
      return { item: publicReport(row), detail: row.detail };
    },
    saveReport(
      actor: string,
      input: ReportInput,
      reportId?: string,
    ): PublicCase {
      return transaction(() => {
        const previous = reportId ? report(reportId) : undefined;
        if (reportId && previous?.owner !== actor) throw notFound();
        if (
          previous &&
          (previous.status === "Vyřešeno" || previous.kind !== input.kind)
        )
          throw new WorkflowError(409, "Toto hlášení už nelze upravit.");
        const id = previous?.id ?? randomUUID();
        const {
          title,
          category,
          description,
          location,
          coordinates,
          radius,
          date,
        } = input;
        const photo =
          input.photo === undefined
            ? (previous?.photo ?? null)
            : input.photo || null;
        const payload = JSON.stringify({
          title,
          category,
          description,
          location,
          coordinates,
          radius,
          date,
          photoVersion: photo ? sha256(photo).slice(0, 12) : undefined,
        });
        if (previous) {
          db.prepare(
            "UPDATE reports SET payload = ?, detail = ?, photo = ? WHERE id = ?",
          ).run(payload, input.detail, photo, id);
        } else {
          db.prepare(
            "INSERT INTO reports VALUES (?, ?, ?, 'Aktivní', ?, ?, ?, ?)",
          ).run(id, actor, input.kind, payload, input.detail, photo, now());
        }
        const item = publicReport({
          id,
          owner: actor,
          kind: input.kind,
          status: "Aktivní",
          payload,
          has_photo: Number(Boolean(photo)),
        });
        const addNotice = db.prepare(
          "INSERT OR IGNORE INTO notices (recipient, case_id, match_id) VALUES (?, ?, ?)",
        );
        for (const match of findSharedMatches(item, allReports())) {
          if (!match.strong) continue;
          addNotice.run(actor, item.id, match.item.id);
          addNotice.run(match.item.owner, match.item.id, item.id);
        }
        return item;
      });
    },
    requestClaim(
      actor: string,
      foundId: string,
      lostId: string,
      answer: string,
    ) {
      return transaction(() => {
        const found = report(foundId);
        if (
          !found ||
          found.kind !== "found" ||
          found.owner === actor ||
          found.status === "Vyřešeno"
        )
          throw new WorkflowError(409, "O tento nález už nelze požádat.");
        if (lostId) {
          const lost = report(lostId);
          if (
            lost?.owner !== actor ||
            lost.kind !== "lost" ||
            lost.status === "Vyřešeno"
          )
            throw new WorkflowError(
              422,
              "Vyberte vlastní aktivní hlášení ztráty.",
            );
        }
        const duplicate = db
          .prepare(
            "SELECT id, status FROM requests WHERE found_id = ? AND claimant = ? AND (lost_id = ? OR status IN ('pending', 'accepted')) ORDER BY status IN ('pending', 'accepted') DESC",
          )
          .get(foundId, actor, lostId);
        if (duplicate?.status === "declined")
          throw new WorkflowError(409, "Toto propojení už bylo uzavřeno.");
        if (duplicate) return String(duplicate.id);
        const id = randomUUID();
        db.prepare(
          "INSERT INTO requests (id, found_id, lost_id, finder, claimant, answer, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)",
        ).run(id, foundId, lostId, found.owner, actor, answer, now());
        return id;
      });
    },
    decide(actor: string, id: string, accept: boolean) {
      return transaction(() => {
        const row = memberRequest(actor, id);
        if (row.finder !== actor) throw notFound();
        if (row.status === (accept ? "accepted" : "declined")) return;
        if (row.status !== "pending")
          throw new WorkflowError(409, "Žádost už byla vyřízena.");
        db.prepare(
          "UPDATE requests SET status = ?, accepted_at = ? WHERE id = ?",
        ).run(accept ? "accepted" : "declined", accept ? now() : null, id);
      });
    },
    decline(actor: string, id: string) {
      return transaction(() => {
        const row = memberRequest(actor, id);
        if (row.status === "declined") return;
        if (row.status === "completed")
          throw new WorkflowError(409, "Předání je už dokončeno.");
        db.prepare("UPDATE requests SET status = 'declined' WHERE id = ?").run(
          id,
        );
      });
    },
    getChat(actor: string, id: string): ChatView {
      const row = memberRequest(actor, id);
      if (!row.accepted_at) throw notFound();
      const messages = db
        .prepare(
          "SELECT id, sender, body, sent_at FROM messages WHERE request_id = ? ORDER BY id",
        )
        .all(id) as {
        id: number;
        sender: string;
        body: string;
        sent_at: string;
      }[];
      return {
        request: asRequest(
          row,
          actor,
          publicReport(report(row.found_id)!).title,
        ),
        messages: messages.map((m) => ({
          id: m.id,
          mine: m.sender === actor,
          text: m.body,
          sentAt: m.sent_at,
        })),
      };
    },
    sendMessage(actor: string, id: string, text: string) {
      return transaction(() => {
        const row = memberRequest(actor, id);
        if (!row.accepted_at) throw notFound();
        if (row.status !== "accepted")
          throw new WorkflowError(409, "Konverzace je už uzavřená.");
        db.prepare(
          "INSERT INTO messages (request_id, sender, body, sent_at) VALUES (?, ?, ?, ?)",
        ).run(id, actor, text, now());
      });
    },
    confirm(actor: string, id: string) {
      return transaction(() => {
        const row = memberRequest(actor, id);
        if (row.status === "completed") return;
        if (row.status !== "accepted")
          throw new WorkflowError(409, "Toto předání nelze potvrdit.");
        if (row.finder === actor) {
          db.prepare(
            "UPDATE requests SET finder_confirmed = COALESCE(finder_confirmed, ?) WHERE id = ?",
          ).run(now(), id);
          if (!row.claimant_confirmed) return;
        } else {
          db.prepare(
            "UPDATE requests SET claimant_confirmed = COALESCE(claimant_confirmed, ?) WHERE id = ?",
          ).run(now(), id);
          if (!row.finder_confirmed) return;
        }
        db.prepare("UPDATE requests SET status = 'completed' WHERE id = ?").run(
          id,
        );
        db.prepare(
          "UPDATE reports SET status = 'Vyřešeno' WHERE id IN (?, ?)",
        ).run(row.found_id, row.lost_id);
        db.prepare(
          "UPDATE requests SET status = 'declined' WHERE id <> ? AND status IN ('pending', 'accepted') AND (found_id = ? OR (lost_id = ? AND lost_id <> ''))",
        ).run(id, row.found_id, row.lost_id);
      });
    },
  };
}
