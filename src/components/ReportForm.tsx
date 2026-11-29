"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, X } from "lucide-react";
import { areaSizes, praguePlaces } from "@/lib/prague";
import {
  categories,
  dateLabel,
  today,
  type Kind,
  type PublicCase,
} from "@/lib/types";
import { findMatches, findSharedMatches } from "@/lib/matching";
import type { ReportEditor, ReportInput } from "@/lib/shared-types";
import { useStore } from "./Store";

const Map = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <div className="map-loading">Načítám mapu…</div>,
});
const steps = ["Co?", "Kde a kdy?", "Kontrola"] as const;

export function ReportForm({
  kind,
  editor,
  onClose,
}: {
  kind: Kind;
  editor?: ReportEditor;
  onClose: () => void;
}) {
  const store = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const item = editor?.item;
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState(item?.title ?? "");
  const [category, setCategory] = useState<PublicCase["category"]>(
    item?.category ?? categories[0],
  );
  const [description, setDescription] = useState(item?.description ?? "");
  const [detail, setDetail] = useState(editor?.detail ?? "");
  const [location, setLocation] = useState(item?.location ?? "");
  const [date, setDate] = useState(item?.date ?? today());
  const [point, setPoint] = useState(item?.coordinates);
  const [radius, setRadius] = useState(item?.radius ?? 250);
  const [photo, setPhoto] = useState<string>();
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<PublicCase>();
  const photoExists =
    photo === undefined ? Boolean(item?.photo) : Boolean(photo);

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => current?.close();
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [step, created]);

  function choosePhoto(file?: File) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      !file.size ||
      file.size > 1_500_000
    ) {
      setError("Vyber JPG, PNG nebo WebP o velikosti do 1,5 MB.");
      return;
    }
    setError("");
    setReading(true);
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.onerror = () => setError("Fotografii se nepodařilo načíst.");
    reader.onloadend = () => setReading(false);
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (
      step === 0 &&
      (title.trim().length < 3 ||
        !description.trim() ||
        (kind === "found" && detail.trim().length < 5))
    ) {
      setError("Doplň název, popis a u nálezu neveřejný poznávací detail.");
      return;
    }
    if (
      step > 0 &&
      (!point || location.trim().length < 3 || !date || date > today())
    ) {
      setError("Vyber přibližné místo v Praze a zadej platné datum události.");
      return;
    }
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (!point || busy) return;
    const input: ReportInput = {
      kind,
      category,
      radius,
      date,
      photo,
      coordinates: point,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      detail: kind === "found" ? detail.trim() : "",
    };
    setBusy(true);
    try {
      if (store.mode === "shared") {
        const result = await store.perform<{ item: PublicCase }>({
          action: "report",
          input,
          reportId: item?.id,
        });
        setCreated(result.item);
      } else {
        const { detail: verification, ...fields } = input;
        const demo: PublicCase = {
          ...fields,
          id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
            byte.toString(16).padStart(2, "0"),
          ).join(""),
          owner: "demo-user",
          status: "Aktivní",
        };
        if (store.add(demo, verification)) setCreated(demo);
        else setError("Uložení se nezdařilo. Zkontroluj dostupnost úložiště.");
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Hlášení se nepodařilo uložit.",
      );
    } finally {
      setBusy(false);
    }
  }

  const matches = !created
    ? []
    : store.mode === "shared"
      ? findSharedMatches(created, store.data.cases)
      : findMatches(created, store.data.cases);

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        // A file picker also emits a cancel event that bubbles to the dialog.
        if (event.target === event.currentTarget) onClose();
      }}
      className="report-dialog wizard-dialog"
      aria-labelledby="report-title"
    >
      <div className="dialog-head">
        <div>
          <p className="muted">
            {editor
              ? "Úprava hlášení"
              : kind === "lost"
                ? "Ztratil jsem"
                : "Našel jsem"}
          </p>
          <h2 id="report-title" ref={heading} tabIndex={-1}>
            {created
              ? editor
                ? "Změny jsou uložené"
                : "Hlášení je zveřejněné"
              : steps[step]}
          </h2>
        </div>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Zavřít formulář"
        >
          <X />
        </button>
      </div>
      {created ? (
        <div className="success-panel">
          <CheckCircle2 size={36} />
          <h3>{matches.length ? "Možné shody" : "Zatím bez shody"}</h3>
          {matches.map((match) => (
            <Link
              key={match.item.id}
              href={`/pripady/${match.item.id}${created.kind === "lost" && store.mode === "shared" ? `?ztrata=${created.id}` : ""}`}
              onClick={onClose}
              className="match-row"
            >
              <span>
                <strong>{match.item.title}</strong>
                {"reasons" in match && (
                  <small>{(match.reasons as string[]).join(" · ")}</small>
                )}
              </span>
              <ArrowRight size={16} />
            </Link>
          ))}
          <Link
            className="primary button"
            href={`/pripady/${created.id}`}
            onClick={onClose}
          >
            Otevřít moje hlášení <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <form className="report-form wizard-form" onSubmit={submit}>
          <p className="wizard-progress" aria-label={`Krok ${step + 1} ze 3`}>
            {step + 1} ze 3
          </p>
          {step === 0 && (
            <>
              <div className="form-grid">
                <label>
                  Název
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    minLength={3}
                    maxLength={100}
                    placeholder="Např. Samsung Galaxy A52"
                  />
                </label>
                <label>
                  Kategorie
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as PublicCase["category"])
                    }
                  >
                    {categories.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Veřejný popis
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={3}
                  placeholder="Barva, typ a další obecné znaky"
                />
              </label>
              {kind === "found" && (
                <label>
                  Neveřejný poznávací detail
                  <textarea
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    required
                    minLength={5}
                    maxLength={500}
                    rows={2}
                  />
                  <small className="muted">
                    {store.mode === "demo"
                      ? "Detail uvidí simulovaná role nálezce."
                      : "Detail zůstane na účtu nálezce."}
                  </small>
                </label>
              )}
              <label>
                Fotografie (volitelné)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    choosePhoto(e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              {photoExists && (
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setPhoto("")}
                >
                  Odebrat fotografii
                </button>
              )}
            </>
          )}
          {step === 1 && (
            <div className="wizard-location">
              <div className="wizard-fields">
                <label>
                  Přibližná lokalita
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    minLength={3}
                    maxLength={100}
                    placeholder="Např. Anděl, Praha 5"
                  />
                </label>
                <label>
                  Vybrat známé místo
                  <select
                    value=""
                    onChange={(e) => {
                      const place = praguePlaces.find(
                        (place) => place.name === e.target.value,
                      );
                      if (place) {
                        setLocation(place.name);
                        setPoint(place.point);
                        setError("");
                      }
                    }}
                  >
                    <option value="">Vyber místo nebo použij mapu</option>
                    {praguePlaces.map((place) => (
                      <option key={place.name}>{place.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Velikost oblasti
                  <select
                    value={radius}
                    onChange={(e) => setRadius(Number(e.target.value))}
                  >
                    {areaSizes.map((entry) => (
                      <option key={entry} value={entry}>
                        {entry} m
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Datum {kind === "lost" ? "ztráty" : "nálezu"}
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    max={today()}
                  />
                </label>
              </div>
              <div className="wizard-map">
                <div className="form-map">
                  <Map
                    point={point}
                    radius={radius}
                    onPick={(value) => {
                      setPoint(value);
                      setError("");
                    }}
                    onOutside={() =>
                      setError("Vyber oblast na území hlavního města Prahy.")
                    }
                  />
                </div>
                <p className="muted">
                  {point
                    ? `Přibližná oblast ${radius} m vybrána.`
                    : "Vyber oblast kliknutím do mapy nebo výběrem známého místa."}
                </p>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="report-review">
              <h3>{title}</h3>
              <p>
                {category} · {dateLabel(date)} · {location} · oblast {radius} m
              </p>
              <p>{description}</p>
              {photoExists && <p>Fotografie bude veřejná.</p>}
              <p className="muted">
                Používej smyšlené údaje a fotografie bez citlivých detailů.
              </p>
            </div>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="wizard-actions">
            {step > 0 && (
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                <ArrowLeft size={16} /> Zpět
              </button>
            )}
            <button className="primary" disabled={busy || reading}>
              {busy
                ? "Ukládám…"
                : step < 2
                  ? "Pokračovat"
                  : editor
                    ? "Uložit změny"
                    : "Zveřejnit hlášení"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
