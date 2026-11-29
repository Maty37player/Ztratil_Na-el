"use client";

import Image from "next/image";
import { useAppActions } from "@/components/Shell";
import { useStore } from "@/components/Store";

export default function Home() {
  const { report } = useAppActions();
  const { mode, shared } = useStore();
  return (
    <main className="home-page">
      <h1>
        Ztratil jsi něco,
        <br />
        nebo něco našel?
      </h1>
      <div className="home-actions">
        <button
          className="home-action lost"
          disabled={mode === "loading"}
          onClick={() => report("lost")}
        >
          <Image src="/figma/search.svg" width={24} height={24} alt="" />
          <span>
            <strong>Ztratil jsem</strong>
            <small>Nahlas ztrátu věci nebo zvířete.</small>
          </span>
          <Image
            src="/figma/arrow.svg"
            width={24}
            height={24}
            alt=""
            className="action-arrow"
          />
        </button>
        <button
          className="home-action found"
          disabled={mode === "loading"}
          onClick={() => report("found")}
        >
          <Image src="/figma/package.svg" width={24} height={24} alt="" />
          <span>
            <strong>Našel jsem</strong>
            <small>Pomoz vrátit věc nebo zvíře.</small>
          </span>
          <Image
            src="/figma/arrow.svg"
            width={24}
            height={24}
            alt=""
            className="action-arrow"
          />
        </button>
      </div>
      <p className="home-note">
        {mode === "shared" && !shared?.account ? (
          <>
            Pro odeslání hlášení se přihlas.
            <br />
            Použij svůj testovací účet.
          </>
        ) : (
          "Popis a přibližné místo doplníš v dalším kroku."
        )}
      </p>
    </main>
  );
}
