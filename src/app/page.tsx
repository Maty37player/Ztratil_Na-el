"use client";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  ArrowRight,
  Map as MapIcon,
  LayoutGrid,
  X,
  ShieldCheck,
} from "lucide-react";
import { categories, normalize, Kind } from "@/lib/types";
import { useStore } from "@/components/Store";
import { CaseCard } from "@/components/CaseCard";
import { ItemIcon } from "@/components/ItemIcon";
const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => <div className="map-loading">Načítám mapu Prahy…</div>,
});
export default function Home() {
  const { data, ready } = useStore(),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [kind, setKind] = useState<Kind | "">(""),
    [selected, setSelected] = useState(""),
    [view, setView] = useState("list"),
    [sort, setSort] = useState("newest");
  const filtered = useMemo(
    () =>
      data.cases
        .filter(
          (c) =>
            c.status !== "Vyřešeno" &&
            (!kind || c.kind === kind) &&
            (!category || c.category === category) &&
            normalize(`${c.title} ${c.description} ${c.location}`).includes(
              normalize(query),
            ),
        )
        .sort((a, b) =>
          sort === "newest"
            ? b.date.localeCompare(a.date)
            : a.date.localeCompare(b.date),
        ),
    [data.cases, query, category, kind, sort],
  );
  const item = filtered.find((c) => c.id === selected);
  return (
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span className="small-dot" />
            MALÉ NÁLEZY. VELKÉ RADOSTI.
          </p>
          <h1>
            Každá věc má
            <br />
            svou cestu <em>domů.</em>
          </h1>
          <p>
            Ztratili jste něco? Nebo něco našli?
            <br />
            Pomozme věcem vrátit se tam, kam patří.
          </p>
        </div>
        <div className="hero-side">
          <span className="city-pill">
            <MapPin size={16} />
            Právě v Praze
          </span>
          <div className="hero-stat">
            <strong>
              {ready
                ? data.cases.filter((c) => c.status !== "Vyřešeno").length
                : "—"}
            </strong>
            <span>
              příběhů čeká
              <br />
              na dobrý konec
            </span>
          </div>
          <span className="hero-note">
            <ShieldCheck size={15} />
            Veřejné lokality jsou vždy přibližné
          </span>
        </div>
      </section>
      <section className="explore">
        <div className="search-row">
          <div className="search-box">
            <Search size={21} />
            <input
              aria-label="Hledat předmět nebo lokalitu"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Co hledáte? Batoh, klíče, sluchátka…"
            />
            {query && (
              <button aria-label="Vymazat hledání" onClick={() => setQuery("")}>
                <X size={16} />
              </button>
            )}
          </div>
          <div className="city-select">
            <MapPin size={17} />
            Praha <span>a okolí</span>
          </div>
          <label className="category-select">
            <SlidersHorizontal size={17} />
            <select
              aria-label="Kategorie"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Všechny kategorie</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="results-toolbar">
          <div className="tabs">
            {(
              [
                ["", "Všechna hlášení"],
                ["lost", "Ztraceno"],
                ["found", "Nalezeno"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className={kind === value ? "selected" : ""}
                onClick={() => setKind(value)}
              >
                {value && <span className={`tab-dot ${value}`} />} {label}
              </button>
            ))}
          </div>
          <span className="result-count">{filtered.length} hlášení</span>
          <label className="sort">
            <select
              aria-label="Řazení hlášení"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Od nejnovějších</option>
              <option value="oldest">Od nejstarších</option>
            </select>
          </label>
          <div className="mobile-toggle">
            <button
              className={view === "list" ? "selected" : ""}
              onClick={() => setView("list")}
            >
              <LayoutGrid size={16} />
              Seznam
            </button>
            <button
              className={view === "map" ? "selected" : ""}
              onClick={() => setView("map")}
            >
              <MapIcon size={16} />
              Mapa
            </button>
          </div>
        </div>
        <div className={`results-layout view-${view}`}>
          <div className="results-list">
            {!ready ? (
              <p className="empty">Načítám hlášení…</p>
            ) : filtered.length ? (
              <div className="cards-grid">
                {filtered.map((c) => (
                  <CaseCard
                    key={c.id}
                    item={c}
                    onLocate={(id) => {
                      setSelected(id);
                      setView("map");
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="empty">
                <Search size={32} />
                <h3>Takový předmět tu zatím není.</h3>
                <p>Zkuste jiná slova nebo změňte filtry.</p>
                <button
                  className="secondary"
                  onClick={() => {
                    setQuery("");
                    setCategory("");
                    setKind("");
                  }}
                >
                  Vymazat filtry
                </button>
              </div>
            )}
          </div>
          <aside className="map-panel">
            <Map items={filtered} selected={selected} onSelect={setSelected} />
            <div className="map-legend">
              <span>
                <i className="lost" />
                Ztraceno
              </span>
              <span>
                <i className="found" />
                Nalezeno
              </span>
            </div>
            {item && (
              <div className="map-preview">
                <div className={`preview-icon ${item.kind}`}>
                  <ItemIcon item={item} size={24} />
                </div>
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.location}</small>
                  <Link href={`/pripady/${item.id}`}>
                    Zobrazit detail <ArrowRight size={14} />
                  </Link>
                </div>
                <button
                  aria-label="Zavřít náhled"
                  onClick={() => setSelected("")}
                >
                  <X size={17} />
                </button>
              </div>
            )}
          </aside>
        </div>
      </section>
      <div className="help-strip">
        <span className="help-icon">
          <ShieldCheck size={22} />
        </span>
        <div>
          <strong>Dobrý pocit začíná malým krokem.</strong>
          <p>Nález může být pro někoho tou nejlepší zprávou dne.</p>
        </div>
        <Link href="/jak-to-funguje">
          Jak to funguje <ArrowRight size={17} />
        </Link>
      </div>
    </main>
  );
}
