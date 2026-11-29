"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  FolderHeart,
  MessagesSquare,
  Pencil,
} from "lucide-react";
import { findSharedMatches } from "@/lib/matching";
import { sharedClient } from "@/lib/repository";
import type {
  ReportEditor,
  RequestView,
  SharedAction,
} from "@/lib/shared-types";
import type { PublicCase } from "@/lib/types";
import { CaseCard } from "./CaseCard";
import { ReportForm } from "./ReportForm";
import { useAppActions } from "./Shell";
import { useStore } from "./Store";

export const requestLabel = (request: RequestView) => {
  switch (request.status) {
    case "pending":
      return "Čeká na rozhodnutí nálezce";
    case "accepted":
      return request.confirmed || request.peerConfirmed
        ? "Čeká na druhé potvrzení"
        : "Žádost přijata";
    case "declined":
      return "Propojení uzavřeno";
    case "completed":
      return "Předání dokončeno";
  }
};

export function RequestCard({ request }: { request: RequestView }) {
  const store = useStore();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function decide(accept: boolean) {
    setBusy(true);
    setError("");
    try {
      await store.perform({ action: "decide", id: request.id, accept });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Žádost se nepodařilo vyřídit.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="request-card">
      <div className="request-heading">
        <Link className="case-name" href={`/pripady/${request.foundId}`}>
          {request.title}
        </Link>
        <span className="status-pill">{requestLabel(request)}</span>
      </div>
      <p className="muted">
        {request.role === "finder" ? "Žadatel" : "Nálezce"} · {request.peer}
      </p>
      {request.answer && (
        <p className="request-answer">
          <strong>Poznávací znak žadatele</strong>
          <br />
          {request.answer}
        </p>
      )}
      {request.role === "finder" && request.status === "pending" && (
        <div className="inline-actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() => void decide(true)}
          >
            Přijmout žádost
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void decide(false)}
          >
            Zamítnout
          </button>
        </div>
      )}
      {request.hasChat && (
        <Link className="secondary button" href={`/chaty/${request.id}`}>
          <MessagesSquare size={17} />{" "}
          {request.status === "accepted" ? "Otevřít chat" : "Otevřít archiv"}
        </Link>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

export function SharedCaseActions({
  item,
  suggestedLoss,
}: {
  item: PublicCase;
  suggestedLoss?: string;
}) {
  const store = useStore();
  const { signIn } = useAppActions();
  const account = store.shared?.account;
  const [claiming, setClaiming] = useState(false);
  const [editor, setEditor] = useState<ReportEditor>();
  const [detail, setDetail] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requests =
    store.shared?.requests.filter((request) => request.foundId === item.id) ??
    [];
  const linked = requests.find(
    (request) => request.status === "pending" || request.status === "accepted",
  );
  const rejected = new Set(
    requests
      .filter((request) => request.status === "declined")
      .map((request) => request.lostId ?? ""),
  );
  const losses = account
    ? store.data.cases.filter(
        (candidate) =>
          candidate.kind === "lost" &&
          candidate.owner === account.id &&
          candidate.status !== "Vyřešeno" &&
          !rejected.has(candidate.id),
      )
    : [];
  const canRequest =
    item.status !== "Vyřešeno" &&
    !linked &&
    (!rejected.has("") || losses.length > 0);
  const defaultLoss = losses.some((loss) => loss.id === suggestedLoss)
    ? suggestedLoss
    : findSharedMatches(item, losses)[0]?.item.id;

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Akci se nepodařilo dokončit.",
      );
    } finally {
      setBusy(false);
    }
  }
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void run(async () => {
      await store.perform({
        action: "request",
        foundId: item.id,
        lostId: String(values.get("loss") ?? "") || undefined,
        answer: String(values.get("answer") ?? ""),
      });
      setClaiming(false);
    });
  }

  return (
    <div className="case-actions">
      {account?.id === item.owner ? (
        <>
          <div className="inline-actions">
            {item.status !== "Vyřešeno" && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () =>
                    setEditor(await sharedClient.edit(item.id)),
                  )
                }
              >
                <Pencil size={16} /> Upravit hlášení
              </button>
            )}
            {item.kind === "found" && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  detail !== undefined
                    ? setDetail(undefined)
                    : void run(async () =>
                        setDetail((await sharedClient.edit(item.id)).detail),
                      )
                }
              >
                {detail !== undefined
                  ? "Skrýt neveřejný detail"
                  : "Zobrazit neveřejný detail"}
              </button>
            )}
          </div>
          {detail !== undefined && (
            <div className="notice">
              <strong>Neveřejný detail nálezce</strong>
              <p>{detail}</p>
            </div>
          )}
          {requests.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </>
      ) : (
        item.kind === "found" && (
          <>
            {canRequest && (
              <button
                className="primary"
                onClick={() => {
                  if (account) setClaiming(!claiming);
                  else {
                    setClaiming(true);
                    signIn();
                  }
                }}
                aria-expanded={Boolean(account && claiming)}
              >
                Tohle by mohlo být moje <ArrowRight size={17} />
              </button>
            )}
            {account && claiming && canRequest && (
              <form className="claim-form" onSubmit={send}>
                <label>
                  Související moje ztráta
                  <select
                    name="loss"
                    defaultValue={
                      defaultLoss ?? (rejected.has("") ? losses[0]?.id : "")
                    }
                  >
                    {!rejected.has("") && (
                      <option value="">Bez souvisejícího hlášení</option>
                    )}
                    {losses.map((loss) => (
                      <option key={loss.id} value={loss.id}>
                        {loss.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Poznávací znak (volitelné)
                  <textarea
                    name="answer"
                    maxLength={500}
                    rows={3}
                    placeholder="Popiš znak, podle kterého věc poznáš"
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Odeslat žádost
                </button>
              </form>
            )}
            {requests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </>
        )
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {editor && account?.id === item.owner && (
        <ReportForm
          kind={editor.item.kind}
          editor={editor}
          onClose={() => setEditor(undefined)}
        />
      )}
    </div>
  );
}

export function SharedCases() {
  const { signIn, report } = useAppActions();
  const store = useStore();
  const [error, setError] = useState("");
  const account = store.shared?.account;
  if (!account)
    return (
      <main className="content-page">
        <h1>Moje případy</h1>
        <p className="muted">
          Po přihlášení uvidíš svoje hlášení, žádosti a shody.
        </p>
        <button className="primary" onClick={signIn}>
          Přihlásit se
        </button>
      </main>
    );
  const own = store.data.cases.filter((item) => item.owner === account.id);
  const notices = store.shared?.notices ?? [];
  const requests = store.shared?.requests ?? [];
  async function perform(action: SharedAction) {
    setError("");
    try {
      await store.perform(action);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Akci se nepodařilo dokončit.",
      );
    }
  }
  return (
    <main className="content-page">
      <div className="page-heading with-action">
        <div>
          <h1>Moje případy</h1>
          <p>Přihlášený účet · {account.name}</p>
        </div>
        <button
          className="secondary"
          onClick={() => void perform({ action: "logout" })}
        >
          Odhlásit se
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="inline-actions section-actions">
        <button className="primary" onClick={() => report("lost")}>
          Ztratil jsem
        </button>
        <button className="secondary" onClick={() => report("found")}>
          Našel jsem
        </button>
      </div>
      {notices.length > 0 && (
        <section className="dashboard-section">
          <h2>
            <Bell size={20} /> Upozornění na shody
          </h2>
          <div className="match-list">
            {notices.map((notice) => (
              <div className="match-row" key={notice.id}>
                <Link
                  href={`/pripady/${notice.caseId}`}
                  onClick={() =>
                    void perform({ action: "read", id: notice.id })
                  }
                >
                  <strong>{notice.title}</strong>
                  <small>{notice.reasons.join(" · ")}</small>
                </Link>
                {!notice.read && (
                  <button
                    className="secondary"
                    onClick={() =>
                      void perform({ action: "read", id: notice.id })
                    }
                  >
                    Označit jako přečtené
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="dashboard-section">
        <h2>Aktivní hlášení</h2>
        {own.some((item) => item.status !== "Vyřešeno") ? (
          <div className="my-grid">
            {own
              .filter((item) => item.status !== "Vyřešeno")
              .map((item) => (
                <CaseCard key={item.id} item={item} />
              ))}
          </div>
        ) : (
          <div className="empty">
            <FolderHeart size={24} />
            <p>Zatím nemáš aktivní hlášení.</p>
          </div>
        )}
      </section>
      <section className="dashboard-section">
        <h2>Žádosti</h2>
        {requests.length ? (
          <div className="request-list">
            {requests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
        ) : (
          <p className="muted">Zatím nemáš žádné žádosti.</p>
        )}
      </section>
      <section className="dashboard-section">
        <h2>Vyřešená hlášení</h2>
        {own.some((item) => item.status === "Vyřešeno") ? (
          <div className="my-grid">
            {own
              .filter((item) => item.status === "Vyřešeno")
              .map((item) => (
                <CaseCard key={item.id} item={item} />
              ))}
          </div>
        ) : (
          <p className="muted">Zatím nemáš vyřešená hlášení.</p>
        )}
      </section>
    </main>
  );
}
