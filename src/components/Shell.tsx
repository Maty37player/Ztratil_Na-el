"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  MapPin,
  ClipboardList,
  House,
  MessagesSquare,
  UserRound,
  X,
} from "lucide-react";
import { Kind } from "@/lib/types";
import { ReportForm } from "./ReportForm";
import { useStore } from "./Store";

const Actions = createContext<{
  report: (kind: Kind) => void;
  signIn: () => void;
} | null>(null);
export function useAppActions() {
  const actions = useContext(Actions);
  if (!actions) throw new Error("Chybí navigace aplikace.");
  return actions;
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    store = useStore(),
    [form, setForm] = useState<Kind | null>(null),
    [login, setLogin] = useState(false),
    [pendingReport, setPendingReport] = useState<Kind | null>(null),
    [resetOpen, setResetOpen] = useState(false);
  const account = store.shared?.account;
  const unread =
    store.shared?.notices.filter((notice) => !notice.read).length ?? 0;
  const incoming =
    store.shared?.requests.filter(
      (request) => request.role === "finder" && request.status === "pending",
    ).length ?? 0;
  const menu = [
    { href: "/", label: "Domů", icon: House },
    ...(store.mode === "shared"
      ? [
          {
            href: "/chaty",
            label: "Chaty",
            icon: MessagesSquare,
            count: incoming,
          },
        ]
      : []),
    { href: "/nastenka", label: "Nástěnka", icon: ClipboardList },
    {
      href: "/moje-pripady",
      label: "Moje případy",
      icon: UserRound,
      count: unread,
    },
  ];
  function report(kind: Kind) {
    if (store.mode === "shared" && !account) {
      setPendingReport(kind);
      setLogin(true);
    } else if (store.mode !== "loading") {
      setForm(kind);
    }
  }
  function signIn() {
    setPendingReport(null);
    setLogin(true);
  }
  return (
    <Actions.Provider value={{ report, signIn }}>
      <header className="header">
        <Link href="/" className="brand">
          <span className="brand-symbol">
            <Image src="/figma/brand.svg" width={24} height={24} alt="" />
          </span>
          <span>Ztratil–Našel</span>
        </Link>
        <nav aria-label="Hlavní navigace" className={`nav-${store.mode}`}>
          {menu.map(({ href, label, icon: Icon, count }) => {
            const current =
              path === href ||
              (href === "/chaty" && path.startsWith("/chaty/")) ||
              (href === "/nastenka" && path.startsWith("/pripady/"));
            return (
              <Link
                href={href}
                key={href}
                aria-current={current ? "page" : undefined}
                className={current ? "active" : ""}
              >
                <span className="nav-icon">
                  <Icon size={22} aria-hidden="true" />
                  {Boolean(count) && (
                    <span className="nav-count" aria-label={`${count} nových`}>
                      {count}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="header-account">
          {store.mode === "shared" &&
            (account ? (
              <Link
                className="secondary button account-link"
                href="/moje-pripady"
                aria-label={`Můj účet · ${account.name}${unread ? ` · ${unread} nových upozornění` : ""}`}
              >
                <UserRound size={18} /> <span>{account.name}</span>
                {unread > 0 && (
                  <span className="nav-count" aria-hidden="true">
                    {unread}
                  </span>
                )}
              </Link>
            ) : (
              <button className="secondary" onClick={signIn}>
                Přihlásit se
              </button>
            ))}
        </div>
      </header>
      {store.error && (
        <div className="global-error" role="alert">
          {store.error}
          {store.mode === "demo" ? (
            <button onClick={() => setResetOpen(true)}>
              Obnovit demo data
            </button>
          ) : (
            <button onClick={() => void store.refresh()}>Zkusit znovu</button>
          )}
        </div>
      )}
      {children}
      <footer>
        <span>
          <MapPin size={14} /> Praha
        </span>
        <Link href="/jak-to-funguje">Jak to funguje</Link>
        {store.mode === "demo" && (
          <button onClick={() => setResetOpen(true)}>Obnovit demo data</button>
        )}
        <span>
          {store.mode === "demo" ? "Lokální demo" : "Testovací verze"} ·
          smyšlené údaje
        </span>
      </footer>
      {resetOpen && (
        <ResetDialog
          onCancel={() => setResetOpen(false)}
          onReset={() => {
            store.reset();
            setResetOpen(false);
          }}
        />
      )}
      {form && <ReportForm kind={form} onClose={() => setForm(null)} />}
      {login && (
        <LoginDialog
          onClose={() => setLogin(false)}
          onSuccess={() => {
            setLogin(false);
            if (pendingReport) setForm(pendingReport);
            setPendingReport(null);
          }}
        />
      )}
    </Actions.Provider>
  );
}

function LoginDialog({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const store = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await store.perform({
        action: "login",
        username: String(data.get("username")),
        password: String(data.get("password")),
      });
      onSuccess();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Přihlášení se nezdařilo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      className="report-dialog login-dialog"
      aria-labelledby="login-title"
    >
      <div className="dialog-head">
        <h2 id="login-title">Přihlášení</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Zavřít přihlášení"
        >
          <X />
        </button>
      </div>
      <form className="report-form" onSubmit={submit}>
        <p className="muted">
          Použij přihlašovací údaje svého testovacího účtu.
        </p>
        <label>
          Přihlašovací jméno
          <input
            name="username"
            autoComplete="username"
            autoFocus
            required
            maxLength={64}
          />
        </label>
        <label>
          Heslo
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={256}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "Přihlašuji…" : "Přihlásit se"}
        </button>
      </form>
    </dialog>
  );
}

function ResetDialog({
  onCancel,
  onReset,
}: {
  onCancel: () => void;
  onReset: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      className="report-dialog reset-dialog"
      aria-labelledby="reset-title"
    >
      <div className="success-panel">
        <p className="eyebrow">NOVÝ ZAČÁTEK</p>
        <h2 id="reset-title">Obnovit demo data?</h2>
        <p>
          Vaše testovací hlášení a žádosti se odstraní. Vrátíme původních 14
          smyšlených případů.
        </p>
        <div className="inline-actions">
          <button className="secondary" onClick={onCancel}>
            Zrušit
          </button>
          <button className="primary" onClick={onReset}>
            Obnovit 14 ukázkových případů
          </button>
        </div>
      </div>
    </dialog>
  );
}
