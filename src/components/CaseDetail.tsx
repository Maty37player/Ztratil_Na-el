"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useStore } from "./Store";
import { ItemIcon } from "./ItemIcon";
import { CaseCard } from "./CaseCard";
import { dateLabel } from "@/lib/types";
import { findMatches, findSharedMatches } from "@/lib/matching";
import { SharedCaseActions } from "./SharedCases";
const Map = dynamic(() => import("./Map"), { ssr: false });
export function CaseDetail({
  id,
  suggestedLoss,
}: {
  id: string;
  suggestedLoss?: string;
}) {
  const store = useStore(),
    [claiming, setClaiming] = useState(false),
    [finder, setFinder] = useState(false),
    [error, setError] = useState("");
  const item = store.data.cases.find((c) => c.id === id);
  if (!store.ready)
    return <main className="content-page">Načítám případ…</main>;
  if (!item)
    return (
      <main className="content-page">
        <h1>Případ nebyl nalezen</h1>
        <p>Mohl být odstraněn při obnovení dema.</p>
        <Link href="/nastenka">Zpět na přehled</Link>
      </main>
    );
  const isShared = store.mode === "shared";
  const own = store.shared?.account?.id === item.owner;
  const sharedMatches = own
    ? findSharedMatches(item, store.data.cases).filter(
        (match) =>
          !store.shared?.requests.some(
            (request) =>
              request.status === "declined" &&
              request.foundId ===
                (item.kind === "found" ? item.id : match.item.id) &&
              request.lostId ===
                (item.kind === "lost" ? item.id : match.item.id),
          ),
      )
    : [];
  const matches = isShared ? [] : findMatches(item, store.data.cases),
    claims = store.data.claims.filter((c) => c.caseId === id),
    pending = claims.some((c) => c.status === "pending");
  return (
    <main className="content-page">
      <Link className="back-link" href="/nastenka">
        <ArrowLeft size={16} />
        Zpět na přehled
      </Link>
      <div className="detail-layout">
        <section>
          <div className={`detail-visual ${item.kind}`}>
            <ItemIcon item={item} size={110} />
            <span className={`badge ${item.kind}`}>
              {item.kind === "lost" ? "Ztraceno" : "Nalezeno"}
            </span>
          </div>
          {item.photo && (
            <Image
              unoptimized
              width={900}
              height={600}
              className="uploaded-photo"
              src={item.photo}
              alt={`Přiložená fotografie: ${item.title}`}
            />
          )}
          {!isShared && (
            <div className="detail-map">
              <Map items={[item]} selected={item.id} />
            </div>
          )}
        </section>
        <section className="detail-info">
          <p className="eyebrow">{item.category}</p>
          <h1>{item.title}</h1>
          <span className="status-pill">
            {item.status === "Aktivní" &&
            (matches.length || sharedMatches.length)
              ? "Možná shoda"
              : item.status}
          </span>
          <div className="detail-facts">
            <span>
              <MapPin size={17} />
              {item.location}
              {item.radius && ` · oblast ${item.radius} m`}
            </span>
            <span>
              <CalendarDays size={17} />
              {dateLabel(item.date)}
            </span>
          </div>
          <h3>Veřejný popis</h3>
          <p>{item.description}</p>
          <p className="muted">
            Poloha je přibližná lokalita hlášení. Nejde o živé sledování
            předmětu ani místo jeho úschovy.
          </p>
          {isShared && (
            <SharedCaseActions
              key={item.id}
              item={item}
              suggestedLoss={suggestedLoss}
            />
          )}
          {!isShared &&
            item.kind === "found" &&
            item.status !== "Vyřešeno" &&
            !pending && (
              <button
                className="primary"
                onClick={() => setClaiming(!claiming)}
              >
                Tohle by mohlo být moje <ArrowRight size={18} />
              </button>
            )}
          {!isShared && claiming && !pending && (
            <form
              className="claim-form"
              onSubmit={(e) => {
                e.preventDefault();
                const answer = String(
                  new FormData(e.currentTarget).get("answer"),
                ).trim();
                if (answer.length < 5) {
                  setError("Doplňte alespoň 5 znaků ověřovací informace.");
                  return;
                }
                const lostCaseId = String(
                  new FormData(e.currentTarget).get("lostCaseId") || "",
                );
                if (store.claim(id, answer, lostCaseId || undefined)) {
                  setClaiming(false);
                  setError("");
                } else setError("Žádost se nepodařilo uložit.");
              }}
            >
              <label>
                Související moje ztráta
                <select
                  name="lostCaseId"
                  aria-label="Související moje ztráta"
                  defaultValue={
                    matches.find(
                      (m) =>
                        m.item.owner === "demo-user" &&
                        m.item.status !== "Čeká na ověření",
                    )?.item.id || ""
                  }
                >
                  <option value="">Bez souvisejícího hlášení</option>
                  {matches
                    .filter(
                      (m) =>
                        m.item.owner === "demo-user" &&
                        m.item.status !== "Čeká na ověření",
                    )
                    .map((m) => (
                      <option value={m.item.id} key={m.item.id}>
                        {m.item.title}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Čím doložíte, že předmět patří vám?
                <textarea
                  name="answer"
                  required
                  minLength={5}
                  maxLength={500}
                  rows={3}
                  placeholder="Popište smyšlený unikátní znak nebo obsah."
                />
              </label>
              <p className="notice">
                Simulace: odpověď není automaticky vyhodnocována. Rozhodnutí si
                vyzkoušíte v roli nálezce.
              </p>
              <button className="primary" type="submit">
                Odeslat žádost
              </button>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}
          {claims.map((c) => (
            <div className="claim-status" key={c.id}>
              <CheckCircle2 size={20} />
              <div>
                <strong>
                  {c.status === "pending"
                    ? "Žádost čeká na ověření"
                    : c.status === "accepted"
                      ? "Nárok byl v simulaci potvrzen"
                      : "Nárok byl v simulaci zamítnut"}
                </strong>
                <p>Jde o stav demonstrační žádosti v tomto prohlížeči.</p>
              </div>
            </div>
          ))}
          {!isShared && item.kind === "found" && (
            <div className="simulation">
              <p>
                <ShieldCheck size={18} />
                <strong>Simulace role nálezce</strong>
              </p>
              <p>
                Vyzkoušejte si rozhodnutí o nároku. Toto přepnutí role není
                skutečné řízení přístupu.
              </p>
              <button className="secondary" onClick={() => setFinder(!finder)}>
                {finder ? "Zavřít simulaci" : "Vyzkoušet roli nálezce"}
              </button>
              {finder && (
                <div className="finder-panel">
                  <p className="eyebrow">NEVEŘEJNÉ · POUZE SIMULOVANÁ ROLE</p>
                  <p>
                    {store.data.privateDetails.find((d) => d.caseId === id)
                      ?.verification || "Ověřovací detail není dostupný."}
                  </p>
                  {claims
                    .filter((c) => c.status === "pending")
                    .map((c) => (
                      <div key={c.id}>
                        <h4>Ověřovací odpověď žadatele</h4>
                        <p>{c.answer}</p>
                        <div className="inline-actions">
                          <button
                            className="primary"
                            onClick={() => store.decide(c.id, true)}
                          >
                            Potvrdit nárok
                          </button>
                          <button
                            className="secondary"
                            onClick={() => store.decide(c.id, false)}
                          >
                            Zamítnout
                          </button>
                        </div>
                      </div>
                    ))}
                  {!pending && (
                    <p className="muted">
                      Nyní tu není žádná žádost k rozhodnutí.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      {isShared && own && (
        <section className="matches-section">
          <h2>Možné shody</h2>
          {sharedMatches.length ? (
            <div className="match-list">
              {sharedMatches.map((match) => (
                <Link
                  className="match-row"
                  key={match.item.id}
                  href={`/pripady/${match.item.id}${item.kind === "lost" ? `?ztrata=${item.id}` : ""}`}
                >
                  <span>
                    <strong>{match.item.title}</strong>
                    <small>{match.reasons.join(" · ")}</small>
                  </span>
                  <ArrowRight size={17} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="muted">Zatím tu není vhodná shoda.</p>
          )}
        </section>
      )}
      {!isShared && (
        <section className="matches-section">
          <h2>
            Možné shody <span>{matches.length}</span>
          </h2>
          <p className="muted">
            Orientační podobnost podle kategorie, slov, vzdálenosti a data.
            Skóre není pravděpodobnost vlastnictví.
          </p>
          {matches.length ? (
            <div className="my-grid">
              {matches.map((m) => (
                <CaseCard key={m.item.id} item={m.item} score={m.score} />
              ))}
            </div>
          ) : (
            <p>Žádná vhodná shoda. Nová hlášení se porovnají automaticky.</p>
          )}
        </section>
      )}
    </main>
  );
}
