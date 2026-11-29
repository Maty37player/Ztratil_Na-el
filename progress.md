# Stav projektu Ztratil–Našel

Aktualizováno 29. 11. 2026. Přehled popisuje aktuální vývojovou verzi `ztratil_nasel_dev`. Tento repozitář slouží ke školnímu odevzdání a jeho kód se aktualizuje při schválení výstupu.

## Hotovo ve vývojové verzi

- Responzivní web pro telefon a počítač s formuláři pro ztrátu a nález. Hlášení může obsahovat fotografii, datum a přibližnou oblast v Praze.
- Pražská mapa a seznam hlášení s vyhledáváním, filtry a přepínáním zobrazení na mobilu.
- Párování ztrát a nálezů podle kategorie, popisu, oblasti a času. Aplikace vysvětlí, proč dvojici navrhla.
- Dva testovací účty se sdílenou databází v místní síti. Po přijetí žádosti si účty mohou psát. Potvrzení předání oběma stranami uzavře případ.

## Ověřeno

- TypeScript, ESLint, produkční sestavení a 15 automatických testů včetně párování, kontroly údajů hlášení, přihlášení a průchodu od žádosti po předání.
- Lokální demo našlo ve 14 smyšlených hlášeních všechny čtyři očekávané dvojice. Ve sdíleném režimu se správně spárovala ztráta a nález stejného modelu Samsung Galaxy A52 a zobrazily se důvody shody.
- Načtení aplikace na dvou počítačích ve stejné Wi‑Fi.

## Zbývá

- Opravit dvě ověřené chybné shody ve sdíleném režimu. Aplikace zatím navrhuje různé generace AirPods Pro a batohy stejného typu odlišné barvy jako silné shody. Po opravě doplnit obě situace do automatických testů.
- Dokončit datový návrh a zaznamenat výsledky zkoušek párování, včetně nalezených chyb a jejich ověření po opravě. Potom schválit a uložit školní verzi prvního výstupu.
- Pro používání mimo místní síť připravit nasazení. Sdílený režim má připravené testovací účty. Veřejná registrace a obnova hesla zatím nejsou součástí aplikace.
- Pro napojení externích hlášení vybrat první zdroj, ověřit podmínky použití a připravit import. Tato funkce zatím není v aplikaci.

## Deník změn

- **29. 11. 2026** — Chat zabírá většinu okna a jeho velikost je stejná bez ohledu na počet zpráv. Zprávy se posouvají uvnitř panelu a pole pro psaní zůstává dole.
- **29. 11. 2026** — Zrušení výběru fotografie už nezavírá formulář ztráty ani nálezu. V prohlížeči jsme ověřili, že rozepsané údaje i dříve přidaná fotka zůstanou zachované a lze pokračovat na další krok.
- **29. 11. 2026** — Ve formulářích ztráty i nálezu stačí popis jedním slovem a delší popis se nekrátí. Test ověřil uložení krátkého i dlouhého popisu a odmítnutí prázdného pole.
- **29. 11. 2026** — Testovací účty Honza a Franta se teď dají používat vedle sebe ve dvou kartách jednoho prohlížeče. Obnovení stránky zachová přihlášení dané karty a odhlášení neukončí práci ve druhé. Ověřeno automatickým testem a proti spuštěnému náhledu. Změna je ve vývojové větvi pro výstup 1.
- **29. 11. 2026** — Zachycena výchozí vývojová verze a založen tento přehled. Po každé změně aplikace uložené do vývojového repozitáře tu přibude datovaný popis toho, co se změnilo, jak jsme výsledek ověřili a co případně ještě zbývá.
