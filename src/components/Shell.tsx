"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef, ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  MapPin,
  RotateCcw,
  Search,
  FolderHeart,
} from "lucide-react";
import { Kind } from "@/lib/types";
import { ReportForm } from "./ReportForm";
import { useStore } from "./Store";
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    store = useStore(),
    [form, setForm] = useState<Kind | null>(null),
    [resetOpen, setResetOpen] = useState(false);
  return (
    <>
      <header className="header">
        <Link href="/" className="brand">
          <span className="brand-symbol">
            <ArrowDownLeft size={19} />
            <ArrowUpRight size={19} />
          </span>
          Ztratil<span className="brand-dash">–</span>Našel
          <span className="demo-tag">DEMO</span>
        </Link>
        <nav>
          <Link className={path === "/" ? "active" : ""} href="/">
            <Search size={16} />
            Prozkoumat
          </Link>
          <Link
            className={path === "/moje-pripady" ? "active" : ""}
            href="/moje-pripady"
          >
            <FolderHeart size={16} />
            Moje případy
          </Link>
          <Link
            className={path === "/jak-to-funguje" ? "active" : ""}
            href="/jak-to-funguje"
          >
            Jak to funguje
          </Link>
        </nav>
        <div className="header-actions">
          <button className="secondary" onClick={() => setForm("lost")}>
            <ArrowUpRight size={17} />
            Ztratil jsem
          </button>
          <button className="primary" onClick={() => setForm("found")}>
            <ArrowDownLeft size={17} />
            Našel jsem
          </button>
        </div>
      </header>
      {store.error && (
        <div className="global-error" role="alert">
          {store.error}
          <button onClick={() => setResetOpen(true)}>Obnovit demo data</button>
        </div>
      )}
      {children}
      <footer>
        <span>
          <MapPin size={14} />
          Spojujeme ztracené věci s jejich příběhy.
        </span>
        <button onClick={() => setResetOpen(true)}>
          <RotateCcw size={13} />
          Obnovit demo data
        </button>
        <span>Lokální demo · pouze smyšlené údaje</span>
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
    </>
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
