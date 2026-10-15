import {
  Search,
  Sparkles,
  ShieldCheck,
  Handshake,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
export default function How() {
  return (
    <main className="content-page how-page">
      <p className="eyebrow">ZTRATIL–NAŠEL</p>
      <h1>
        Pomoci je jednodušší,
        <br />
        než si myslíte.
      </h1>
      <p className="lead">Čtyři malé kroky. Jeden dobrý konec.</p>
      <div className="how-grid">
        {[
          {
            icon: Search,
            title: "Nahlaste předmět",
            text: "Vyberte Ztratil jsem nebo Našel jsem. Přidejte popis, datum a přibližné místo na mapě.",
          },
          {
            icon: Sparkles,
            title: "Objevte možné shody",
            text: "Porovnáváme kategorie, slova v popisu, vzdálenost a čas. Skóre udává podobnost, nikoli jistotu vlastnictví.",
          },
          {
            icon: ShieldCheck,
            title: "Vyzkoušejte ověření",
            text: "U nálezu zadejte smyšlený ověřovací detail. V simulované roli nálezce můžete žádost potvrdit nebo zamítnout.",
          },
          {
            icon: Handshake,
            title: "Uzavřete příběh",
            text: "Potvrzený nárok označí související případy za vyřešené. Skutečné předání předmětu není součástí dema.",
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
      <div className="simulation">
        <h2>Co v demu vyzkoušíte</h2>
        <p>
          Čtrnáct smyšlených hlášení z Prahy zahrnuje čtyři záměrné dvojice. V
          „Moje případy“ otevřete černý batoh, vyberte shodu a odešlete žádost.
          Poté si na detailu nálezu přepněte simulovanou roli nálezce.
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
    </main>
  );
}
