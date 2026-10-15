"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { X, CheckCircle2, Upload, ArrowRight, ShieldCheck } from "lucide-react";
import { categories, Kind, PublicCase, today } from "@/lib/types";
import { useStore } from "./Store";
import { findMatches } from "@/lib/matching";
const Map = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <div className="map-loading">Načítám mapu…</div>,
});
export function ReportForm({
  kind,
  onClose,
}: {
  kind: Kind;
  onClose: () => void;
}) {
  const store = useStore(),
    dialog = useRef<HTMLDialogElement>(null);
  const [created, setCreated] = useState<PublicCase | null>(null),
    [error, setError] = useState(""),
    [point, setPoint] = useState<[number, number]>(),
    [photo, setPhoto] = useState<string>(),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  async function image(file?: File) {
    setError("");
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 1_500_000
    ) {
      setError("Vyberte JPG, PNG nebo WebP o velikosti do 1,5 MB.");
      return;
    }
    setBusy(true);
    try {
      const value = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setPhoto(value);
    } catch {
      setError("Fotografii se nepodařilo načíst.");
    } finally {
      setBusy(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const title = String(form.get("title")).trim(),
      description = String(form.get("description")).trim(),
      location = String(form.get("location")).trim(),
      date = String(form.get("date")),
      detail = String(form.get("detail") || "").trim();
    if (
      title.length < 3 ||
      description.length < 10 ||
      location.length < 3 ||
      !point ||
      !date ||
      date > today() ||
      (kind === "found" && detail.length < 5)
    ) {
      setError(
        "Vyplňte název (alespoň 3 znaky), popis (10 znaků), lokalitu a datum. Vyberte místo na mapě; nález potřebuje také neveřejný detail (5 znaků).",
      );
      return;
    }
    const item: PublicCase = {
      id: crypto.randomUUID(),
      kind,
      title,
      description,
      location,
      date,
      category: form.get("category") as PublicCase["category"],
      coordinates: point,
      photo,
      owner: "demo-user",
      status: "Aktivní",
    };
    if (store.add(item, detail)) setCreated(item);
    else setError("Uložení se nezdařilo. Zkontrolujte dostupnost úložiště.");
  }
  const matches = created ? findMatches(created, store.data.cases) : [];
  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      className="report-dialog"
      aria-labelledby="report-title"
    >
      <div className="dialog-head">
        <div>
          <p className="eyebrow">NOVÉ HLÁŠENÍ</p>
          <h2 id="report-title">
            {created
              ? "Hlášení je na světě."
              : kind === "lost"
                ? "Co jste ztratili?"
                : "Co jste našli?"}
          </h2>
        </div>
        <button
          className="icon-button"
          aria-label="Zavřít formulář"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {created ? (
        <div className="success-panel">
          <CheckCircle2 size={48} />
          <p>Váš předmět je uložený v tomto prohlížeči.</p>
          <h3>
            {matches.length
              ? "Našli jsme předměty, které by mohly odpovídat vašemu hlášení."
              : "Zatím tu není vhodná shoda."}
          </h3>
          <p className="muted">
            Skóre vyjadřuje podobnost záznamů, nikoli pravděpodobnost
            vlastnictví.
          </p>
          {matches.map((m) => (
            <Link
              onClick={onClose}
              className="match-row"
              key={m.item.id}
              href={`/pripady/${m.item.id}`}
            >
              {m.item.title}
              <span>
                {m.score} / 100 <ArrowRight size={16} />
              </span>
            </Link>
          ))}
          <Link
            onClick={onClose}
            className="primary button"
            href={`/pripady/${created.id}`}
          >
            Otevřít moje hlášení <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="report-form">
          <p className="muted">
            Pár detailů může pomoci vrátit věc správnému člověku.
          </p>
          <label>
            Název předmětu
            <input
              name="title"
              required
              minLength={3}
              maxLength={100}
              placeholder="Např. černý batoh na notebook"
            />
          </label>
          <div className="form-grid">
            <label>
              Kategorie
              <select name="category" aria-label="Kategorie">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Datum {kind === "lost" ? "ztráty" : "nálezu"}
              <input
                type="date"
                name="date"
                required
                defaultValue={today()}
                max={today()}
              />
            </label>
          </div>
          <label>
            Veřejný popis
            <textarea
              name="description"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              placeholder="Barva, typ a další obecné znaky. Unikátní detaily si nechte pro ověření."
            />
          </label>
          <label>
            Přibližná lokalita
            <input
              name="location"
              required
              minLength={3}
              maxLength={100}
              placeholder="Např. Anděl, Praha 5"
            />
          </label>
          <div className="form-map">
            <Map onPick={setPoint} point={point} />
          </div>
          <p className="field-help">
            {point
              ? `Vybraná přibližná poloha: ${point[1].toFixed(3)}, ${point[0].toFixed(3)}`
              : "Vyberte kliknutím místo na mapě. Ukládáme pouze zaokrouhlenou polohu."}
          </p>
          <label className="upload">
            <Upload size={18} />
            {photo
              ? "Fotografie připravena · změnit"
              : "Přidat fotografii (volitelné)"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void image(e.target.files?.[0])}
            />
          </label>
          {photo && (
            <button
              type="button"
              className="text-button"
              onClick={() => setPhoto(undefined)}
            >
              Odebrat fotografii
            </button>
          )}
          {kind === "found" && (
            <label>
              <span>
                <ShieldCheck size={16} />
                Neveřejný ověřovací detail
              </span>
              <textarea
                name="detail"
                aria-label="Neveřejný ověřovací detail"
                required
                minLength={5}
                maxLength={500}
                rows={2}
                placeholder="Pouze smyšlený detail pro simulované ověření."
              />
              <small>
                Uvidíte ho jen v označené simulované roli nálezce. localStorage
                není zabezpečené úložiště.
              </small>
            </label>
          )}
          <p className="notice">
            Demo: zadávejte pouze smyšlené údaje a fotografie bez citlivých
            detailů. Fotografie bude veřejná.
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? "Načítám fotografii…" : "Zveřejnit hlášení"}
            <ArrowRight size={18} />
          </button>
        </form>
      )}
    </dialog>
  );
}
