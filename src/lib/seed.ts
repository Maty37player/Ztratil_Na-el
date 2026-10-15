import { DemoData, PublicCase, Category, Kind } from "./types";
const rows: [Kind, string, Category, string, string, number, number][] = [
  [
    "lost",
    "Černý batoh na notebook",
    "Batohy a tašky",
    "Černý studentský batoh s přihrádkou na notebook. Ztracený cestou z tramvaje.",
    "Anděl, Praha 5",
    14.404,
    50.072,
  ],
  [
    "found",
    "Tmavý studentský batoh",
    "Batohy a tašky",
    "Černý batoh na notebook nalezený na lavičce poblíž Smíchova.",
    "Smíchov, Praha 5",
    14.408,
    50.074,
  ],
  [
    "lost",
    "Klíče s modrou klíčenkou",
    "Klíče",
    "Svazek tří klíčů s modrou klíčenkou, nejspíš v parku.",
    "Letenské sady, Praha 7",
    14.425,
    50.098,
  ],
  [
    "found",
    "Svazek klíčů",
    "Klíče",
    "Tři klíče s modrou klíčenkou nalezené během procházky v Letenských sadech.",
    "Letná, Praha 7",
    14.429,
    50.1,
  ],
  [
    "lost",
    "Bílá bezdrátová sluchátka",
    "Elektronika",
    "Bílá bezdrátová sluchátka v bílém pouzdře. Ztracena poblíž metra.",
    "Náměstí Míru, Praha 2",
    14.437,
    50.075,
  ],
  [
    "found",
    "Bílá sluchátka v pouzdře",
    "Elektronika",
    "Bílá bezdrátová sluchátka nalezená v pouzdře u metra.",
    "Vinohrady, Praha 2",
    14.441,
    50.076,
  ],
  [
    "found",
    "Hnědá kožená peněženka",
    "Peněženky",
    "Menší hnědá kožená peněženka nalezená v okolí náměstí.",
    "Jiřího z Poděbrad, Praha 3",
    14.45,
    50.078,
  ],
  [
    "lost",
    "Hnědá peněženka",
    "Peněženky",
    "Hnědá kožená peněženka, ztracená při cestě přes Vinohrady.",
    "Vinohrady, Praha 3",
    14.447,
    50.079,
  ],
  [
    "lost",
    "Telefon v zeleném krytu",
    "Elektronika",
    "Mobilní telefon v zeleném krytu. Ztratil se při cestě do práce.",
    "Karlín, Praha 8",
    14.458,
    50.094,
  ],
  [
    "found",
    "Žlutý skládací deštník",
    "Oblečení a doplňky",
    "Žlutý skládací deštník ponechaný u zastávky tramvaje.",
    "Holešovice, Praha 7",
    14.445,
    50.105,
  ],
  [
    "lost",
    "Červená sportovní taška",
    "Batohy a tašky",
    "Červená sportovní taška s bílým pruhem. Uvnitř oblečení na trénink.",
    "Chodov, Praha 11",
    14.49,
    50.031,
  ],
  [
    "found",
    "Modrá dětská rukavice",
    "Oblečení a doplňky",
    "Jedna modrá dětská rukavice nalezená u hřiště.",
    "Stromovka, Praha 7",
    14.417,
    50.108,
  ],
  [
    "found",
    "Černý telefon bez krytu",
    "Elektronika",
    "Starší černý telefon bez krytu, nalezený na chodníku.",
    "Dejvice, Praha 6",
    14.394,
    50.103,
  ],
  [
    "lost",
    "Stříbrný přívěsek",
    "Ostatní",
    "Stříbrný přívěsek ve tvaru měsíce na jemném řetízku.",
    "Malá Strana, Praha 1",
    14.402,
    50.089,
  ],
];
export function seedData(): DemoData {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  const cases: PublicCase[] = rows.map((row, i) => {
    const d = new Date(base);
    d.setDate(d.getDate() - (i < 8 ? 2 : 4));
    return {
      id: `seed-${i}`,
      kind: row[0],
      title: row[1],
      category: row[2],
      description: row[3],
      location: row[4],
      coordinates: [row[5], row[6]],
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
      owner: i === 0 || i === 2 ? "demo-user" : "seed-user",
      status: "Aktivní",
    };
  });
  return {
    version: 1,
    cases,
    claims: [],
    privateDetails: cases
      .filter((c) => c.kind === "found")
      .map((c) => ({
        caseId: c.id,
        verification:
          c.id === "seed-1"
            ? "Uvnitř je fiktivní zelený zápisník s nápisem LUNA."
            : "Smyšlený ověřovací detail: malá hvězdička na vnitřní straně.",
      })),
  };
}
