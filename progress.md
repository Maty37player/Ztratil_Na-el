# Stav projektu Ztratil–Našel

Aktualizováno 19. 12. 2026. Přehled shrnuje stav a průběh práce na projektu Ztratil–Našel (online beta na [reseek.app](https://reseek.app)). Tento repozitář slouží ke školnímu odevzdání a jeho kód se aktualizuje při schválení výstupu.

Na výstupu 1 jsme pracovali během tří společných setkání. Změny jsme do Gitu uložili až při posledním setkání, proto je většina commitů z jednoho dne. Co každý z nás dělal a co jsme ověřili společně, je v samostatných soupisech. [Soupis Matouše](vystup-1-matous-masin.md) · [Soupis Štěpána](vystup-1-stepan-jurena.md)

## Deník změn

- **19. 12. 2026** — Aplikaci jsme převedli na bezplatný cloudový provoz na **Vercel** a **Supabase (PostgreSQL + Auth)** a napojili vlastní doménu **`reseek.app`** přes Cloudflare DNS s automatickým HTTPS certifikátem (včetně přesměrování z `www.reseek.app`). Uživatelé se teď mohou sami registrovat, přihlašovat, odhlašovat a obnovit zapomenuté heslo; neveřejné poznávací detaily nálezů jsou v PostgreSQL oddělené v samostatné tabulce s databázovými právy (RLS). Ověřili jsme kontrolu typů, lint, všech 26 automatických testů, produkční sestavení i odpovědi živého webu (`/` , `/nastenka`, `/rozsirene-hledani`, `/obnova-hesla` a `/api/ztratil` v režimu Supabase). Zbývá vyzkoušet ostrý průchod registrace a předání dvěma novými účty na `reseek.app` a připravit podklady k odevzdání dalších výstupů.

- **29. 11. 2026** — Do hlavní vývojové větve jsme sloučili nejprve výstup 1 s opravou párování rozdílných modelů a barev, potom výstup 2 s úpravami chatu a fotek. Railway teď nasazuje hlavní větev na stejné adrese. Prošlo všech 19 testů, kontrola typů, lint a sestavení. Na webu dál fungují oba testovací účty, uložený chat a zobrazení hlášení s fotkou i bez ní.

- **29. 11. 2026** — V detailu hlášení má fotografie přednost. Ikona kategorie se zobrazí jen bez dostupné fotky.

- **29. 11. 2026** — Výstup 1 jsme ověřili na verzi aplikace dostupné ve školním vydání. Párování vyřadí různé generace AirPods Pro, A52 proti A53 a batohy se zadanou odlišnou barvou. V prohlížeči prošly oba formuláře, mapa a filtrování. Aplikace nabídla i obecně popsaný telefon a u správné dvojice A52 vysvětlila shodu společným modelem a překryvem oblastí. Prošly kontrola typů, lint, všech 19 testů a sestavení. [Školní vydání](https://github.com/Maty37player/Ztratil_Na-el/tree/vystup-1.2) · [Soupis Matouše](vystup-1-matous-masin.md) · [Soupis Štěpána](vystup-1-stepan-jurena.md)

- **29. 11. 2026** — Fotky ztrát i nálezů se zobrazují přímo na kartách nástěnky. Klepnutím na náhled se otevře detail. Když fotka chybí nebo se nenačte, zobrazí se ikona kategorie. Náhledy jsme ověřili v prohlížeči na mobilní i desktopové šířce, v lokálním demu i ve sdíleném režimu. Prošly také kontroly TypeScriptu, lint, build a všech 15 testů.
- **29. 11. 2026** — V chatu Enter odešle zprávu a Shift+Enter vloží nový řádek.
- **29. 11. 2026** — Chat zabírá většinu okna a jeho velikost je stejná bez ohledu na počet zpráv. Zprávy se posouvají uvnitř panelu a pole pro psaní zůstává dole.
- **29. 11. 2026** — Zrušení výběru fotografie už nezavírá formulář ztráty ani nálezu. V prohlížeči jsme ověřili, že rozepsané údaje i dříve přidaná fotka zůstanou zachované a lze pokračovat na další krok.
- **29. 11. 2026** — Ve formulářích ztráty i nálezu stačí popis jedním slovem a delší popis se nekrátí. Test ověřil uložení krátkého i dlouhého popisu a odmítnutí prázdného pole.
- **29. 11. 2026** — Testovací účty Honza a Franta se teď dají používat vedle sebe ve dvou kartách jednoho prohlížeče. Obnovení stránky zachová přihlášení dané karty a odhlášení neukončí práci ve druhé. Ověřeno automatickým testem a proti spuštěnému náhledu. Změna je ve vývojové větvi pro výstup 1.
- **29. 11. 2026** — Zachycena výchozí vývojová verze a založen tento přehled. Po každé změně aplikace uložené do vývojového repozitáře tu přibude datovaný popis toho, co se změnilo, jak jsme výsledek ověřili a co případně ještě zbývá.
