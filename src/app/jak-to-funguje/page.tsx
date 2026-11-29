"use client";

import {
  Search,
  Sparkles,
  ShieldCheck,
  Handshake,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useStore } from "@/components/Store";
export default function How() {
  const { mode } = useStore();
  const demo = mode === "demo";
  return (
    <main className="content-page how-page">
      <h1>Jak to funguje</h1>
      <div className="how-grid">
        {[
          {
            icon: Search,
            title: "Nahlas ztrátu nebo nález",
            text: "Přidej popis, datum a přibližnou oblast v Praze.",
          },
          {
            icon: Sparkles,
            title: "Projdi možné shody",
            text: "Podobnost se počítá z kategorie, popisu, vzdálenosti a data.",
          },
          {
            icon: ShieldCheck,
            title: "Pošli žádost",
            text: demo
              ? "V simulované roli nálezce můžeš žádost potvrdit nebo zamítnout."
              : "Po přijetí žádosti se otevře soukromý chat s druhým účastníkem.",
          },
          {
            icon: Handshake,
            title: "Potvrď předání",
            text: demo
              ? "Potvrzením v simulaci se případy označí jako vyřešené."
              : "Po předání potvrdí výsledek oba. Hlášení se uzavřou a chat se archivuje.",
          },
        ].map((step, i) => (
          <article key={step.title}>
            <span className="step-number">0{i + 1}</span>
            <step.icon size={32} />
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </article>
        ))}
      </div>
      {demo && (
        <div className="simulation">
          <h2>Co v demu vyzkoušíte</h2>
          <p>
            Čtrnáct smyšlených hlášení z Prahy zahrnuje čtyři záměrné dvojice. V
            „Moje případy“ otevřete černý batoh, vyberte shodu a odešlete
            žádost. Poté si na detailu nálezu přepněte simulovanou roli nálezce.
          </p>
          <p>
            Data zůstávají v localStorage vašeho prohlížeče. Neexistují skutečné
            účty, bezpečné soukromé úložiště, chat ani notifikace. Používejte
            výhradně testovací informace. Neveřejné detaily nejsou součástí
            veřejných karet ani mapových značek, ale lze je přečíst z úložiště
            prohlížeče.
          </p>
          <Link className="primary button" href="/moje-pripady">
            Vyzkoušet ukázkový případ <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </main>
  );
}
