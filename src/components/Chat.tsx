"use client";

import Link from "next/link";
import { ArrowLeft, Handshake, MessageCircle, Send } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { sharedClient } from "@/lib/repository";
import type { ChatView, SharedAction } from "@/lib/shared-types";
import { useAppActions } from "./Shell";
import { RequestCard, requestLabel } from "./SharedCases";
import { useStore } from "./Store";

function ChatAccess({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const { signIn } = useAppActions();
  if (store.mode === "loading")
    return <main className="content-page">Načítám…</main>;
  if (store.mode === "demo")
    return (
      <main className="content-page">
        <h1>Chaty</h1>
        <p className="muted">
          Soukromé zprávy jsou dostupné v režimu se dvěma účty.
        </p>
        <Link className="secondary button" href="/jak-to-funguje">
          Jak to funguje
        </Link>
      </main>
    );
  if (!store.shared?.account)
    return (
      <main className="content-page">
        <h1>Chaty</h1>
        <p className="muted">Přihlas se a otevři svoje konverzace.</p>
        <button className="primary" onClick={signIn}>
          Přihlásit se
        </button>
      </main>
    );
  return children;
}

export function ChatInbox() {
  const store = useStore();
  const [archive, setArchive] = useState(false);
  const requests = store.shared?.requests ?? [];
  const visible = requests.filter((request) =>
    archive
      ? request.hasChat && request.status !== "accepted"
      : request.status === "accepted",
  );
  const incoming = requests.filter((request) => request.status === "pending");
  return (
    <ChatAccess>
      <main className="content-page chat-inbox">
        <div className="page-heading">
          <h1>Chaty</h1>
          <p>Domluv se na předání nalezené věci.</p>
        </div>
        {incoming.length > 0 && (
          <section className="dashboard-section">
            <h2>Čekající žádosti</h2>
            <div className="request-list">
              {incoming.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </div>
          </section>
        )}
        <div
          className="tabs chat-tabs"
          role="group"
          aria-label="Přehled konverzací"
        >
          <button
            aria-pressed={!archive}
            className={!archive ? "selected" : ""}
            onClick={() => setArchive(false)}
          >
            Aktivní
          </button>
          <button
            aria-pressed={archive}
            className={archive ? "selected" : ""}
            onClick={() => setArchive(true)}
          >
            Archiv
          </button>
        </div>
        {visible.length > 0 ? (
          <div className="request-list">
            {visible.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <MessageCircle size={28} />
            <p>
              {archive
                ? "Archiv je zatím prázdný."
                : "Zatím nemáš žádné otevřené konverzace."}
            </p>
          </div>
        )}
      </main>
    </ChatAccess>
  );
}

export function ChatPage({ id }: { id: string }) {
  const store = useStore();
  const account = store.shared?.account;
  return (
    <ChatAccess>
      {account && <Conversation key={`${id}-${account.id}`} id={id} />}
    </ChatAccess>
  );
}

const timeFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Prague",
});

function Conversation({ id }: { id: string }) {
  const store = useStore();
  const [chat, setChat] = useState<ChatView>();
  const [problem, setProblem] = useState("");
  const [actionError, setActionError] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [declining, setDeclining] = useState(false);
  const sequence = useRef(0);
  const messages = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    const run = ++sequence.current;
    try {
      const next = await sharedClient.chat(id);
      if (run !== sequence.current) return;
      setChat(next);
      setProblem("");
    } catch (error) {
      if (run !== sequence.current) return;
      setProblem(
        error instanceof Error
          ? error.message
          : "Konverzaci se nepodařilo načíst.",
      );
    }
  }, [id]);
  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const interval = window.setInterval(() => void refresh(), 2500);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      sequence.current += 1;
    };
  }, [refresh]);
  const count = chat?.messages.length ?? 0;
  const lastMessage = chat?.messages.at(-1)?.id;
  useEffect(() => {
    if (messages.current)
      messages.current.scrollTop = messages.current.scrollHeight;
  }, [count, lastMessage]);

  async function perform(action: SharedAction) {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await store.perform(action);
      if (action.action === "message") setDraft("");
      setConfirming(false);
      setDeclining(false);
      await refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Akci se nepodařilo dokončit.",
      );
    } finally {
      setBusy(false);
    }
  }
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.trim()) void perform({ action: "message", id, text: draft });
  }
  return (
    <main className="content-page conversation">
      <Link className="back-link" href="/chaty">
        <ArrowLeft size={16} /> Zpět na chaty
      </Link>
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      {!chat && !problem && <p role="status">Načítám konverzaci…</p>}
      {chat && (
        <>
          <div className="page-heading with-action">
            <div>
              <h1>Chat s uživatelem {chat.request.peer}</h1>
              <Link href={`/pripady/${chat.request.foundId}`}>
                {chat.request.title}
              </Link>
            </div>
            <span className="status-pill">{requestLabel(chat.request)}</span>
          </div>
          <div
            className="conversation-messages"
            ref={messages}
            role="log"
            aria-label="Zprávy v konverzaci"
          >
            {chat.messages.length ? (
              chat.messages.map((message) => (
                <article
                  className={`chat-bubble${message.mine ? " mine" : ""}`}
                  key={message.id}
                >
                  <p>{message.text}</p>
                  <small>
                    {message.mine ? "Ty" : chat.request.peer} ·{" "}
                    {timeFormatter.format(new Date(message.sentAt))}
                  </small>
                </article>
              ))
            ) : (
              <p className="muted">Tady se můžeš domluvit na předání.</p>
            )}
          </div>
          {chat.request.status === "accepted" && (
            <>
              <form className="chat-composer" onSubmit={send}>
                <label className="sr-only" htmlFor="message-draft">
                  Zpráva
                </label>
                <textarea
                  id="message-draft"
                  value={draft}
                  maxLength={2000}
                  rows={2}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Napiš zprávu…"
                />
                <button className="primary" disabled={busy || !draft.trim()}>
                  <Send size={17} /> Odeslat
                </button>
              </form>
              <div className="handoff-actions">
                {chat.request.confirmed ? (
                  <p className="muted">
                    Tvoje potvrzení je uložené. Čekáme na druhého účastníka.
                  </p>
                ) : confirming ? (
                  <div className="notice">
                    <p>
                      {chat.request.role === "finder"
                        ? "Potvrď, že už jsi věc předal."
                        : "Potvrď, že už jsi věc převzal."}
                    </p>
                    <div className="inline-actions">
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => void perform({ action: "confirm", id })}
                      >
                        Ano, potvrdit
                      </button>
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => setConfirming(false)}
                      >
                        Zpět
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => {
                      setDeclining(false);
                      setConfirming(true);
                    }}
                  >
                    <Handshake size={19} />{" "}
                    {chat.request.role === "finder"
                      ? "Potvrdit předání"
                      : "Potvrdit převzetí"}
                  </button>
                )}
                {declining ? (
                  <div className="notice">
                    <p>
                      Tato konverzace se přesune do archivu. Hlášení zůstanou
                      aktivní.
                    </p>
                    <div className="inline-actions">
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => void perform({ action: "decline", id })}
                      >
                        Uzavřít propojení
                      </button>
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => setDeclining(false)}
                      >
                        Zpět
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => {
                      setConfirming(false);
                      setDeclining(true);
                    }}
                  >
                    Není to moje věc
                  </button>
                )}
              </div>
            </>
          )}
          {actionError && (
            <p className="error" role="alert">
              {actionError}
            </p>
          )}
          {chat.request.status !== "accepted" && (
            <p className="notice">Konverzace je uložená v archivu.</p>
          )}
        </>
      )}
    </main>
  );
}
