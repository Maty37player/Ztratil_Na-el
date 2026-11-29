"use client";
import Link from "next/link";
import { ArrowRight, FolderHeart } from "lucide-react";
import { useStore } from "@/components/Store";
import { CaseCard } from "@/components/CaseCard";
import { findMatches } from "@/lib/matching";
import { SharedCases } from "@/components/SharedCases";
export default function MyCases() {
  const store = useStore();
  if (store.mode === "shared") return <SharedCases />;
  if (!store.ready)
    return <main className="content-page">Načítám případy…</main>;
  const own = store.data.cases.filter((c) => c.owner === "demo-user");
  return (
    <main className="content-page">
      <p className="eyebrow">VÁŠ DEMONSTRAČNÍ PROSTOR</p>
      <h1>Moje případy</h1>
      <p className="lead">Vaše hlášení a každý krok na cestě k nalezení.</p>
      <p className="notice">
        Bez přihlášení: tato role i její hlášení existují pouze v tomto
        prohlížeči. Dvě ukázkové ztráty jsou připravené k vyzkoušení.
      </p>
      {!store.ready ? (
        <p>Načítám…</p>
      ) : !own.length ? (
        <div className="empty">
          <FolderHeart />
          <h3>Zatím jste nic nenahlásili.</h3>
          <p>Začněte tlačítkem Ztratil jsem nebo Našel jsem.</p>
        </div>
      ) : (
        <div className="my-grid">
          {own.map((item) => {
            const matches = findMatches(item, store.data.cases);
            const status =
              item.status === "Aktivní" && matches.length
                ? "Možná shoda"
                : item.status;
            return (
              <div className="my-case" key={item.id}>
                <CaseCard item={item} />
                <div className="my-status">
                  <span className="status-pill">{status}</span>
                  <button
                    className="text-button"
                    disabled={item.status === "Čeká na ověření"}
                    onClick={() =>
                      store.status(
                        item.id,
                        item.status === "Vyřešeno" ? "Aktivní" : "Vyřešeno",
                      )
                    }
                  >
                    {item.status === "Vyřešeno"
                      ? "Znovu otevřít"
                      : "Označit za vyřešené"}
                  </button>
                </div>
                <Link className="my-link" href={`/pripady/${item.id}`}>
                  {matches.length
                    ? `${matches.length} možné shody`
                    : "Otevřít případ"}
                  <ArrowRight size={16} />
                </Link>
              </div>
            );
          })}
        </div>
      )}
      <h2 className="section-title">Moje žádosti o ověření</h2>
      {!store.data.claims.length ? (
        <p className="muted">
          Otevřete nález a klikněte na „Tohle by mohlo být moje“.
        </p>
      ) : (
        store.data.claims.map((c) => (
          <Link className="match-row" key={c.id} href={`/pripady/${c.caseId}`}>
            {store.data.cases.find((i) => i.id === c.caseId)?.title}
            <span>
              {c.status === "pending"
                ? "Čeká na ověření"
                : c.status === "accepted"
                  ? "Potvrzeno"
                  : "Zamítnuto"}
              <ArrowRight size={16} />
            </span>
          </Link>
        ))
      )}
    </main>
  );
}
