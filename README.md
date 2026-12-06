# Ztratil–Našel

## Výstup 1

1. **[Otevřít aplikaci Ztratil–Našel](https://ztratilnaseldev.up.railway.app/)** – živý web. Na Nástěnce si můžete bez přihlášení prohlédnout mapu ztrát a nálezů v Praze, vyhledávání a filtry.
2. **[Zobrazit historii práce na GitHubu](https://github.com/Maty37player/Ztratil_Na-el/commits/main/)** – přehled commitů se změnami, daty a jejich autory.

### Soupisy práce

- [Matouš Mašín](vystup-1-matous-masin.md) – formuláře, mapa, vysvětlení shod a návod k ukázce.
- [Štěpán Juřena](vystup-1-stepan-jurena.md) – návrh dat, oprávnění a výsledky testů.
- [Deník změn](progress.md) · [Zdrojový kód verze odevzdané pro výstup 1](https://github.com/Maty37player/Ztratil_Na-el/tree/vystup-1.1)

## Instalace a spuštění lokálního dema

Vyžaduje Node.js 20.9+ a npm. Ve složce projektu na Windows:

```powershell
npm.cmd install
npm.cmd run dev
```

Otevřete http://127.0.0.1:3000 (nebo port vypsaný serverem). Pro produkční režim:

```powershell
npm.cmd run build
npm.cmd start
```

Kontroly: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`.

## Funkce a rychlý scénář

- `/`: mapa Prahy, 14 smyšlených hlášení, hledání bez ohledu na diakritiku, kategorie, ztráty/nálezy, řazení, výběr značek a mobilní mapa/seznam.
- Tlačítka Ztratil jsem / Našel jsem: validovaný formulář, výběr přibližného místa kliknutím do mapy, datum, fotografie JPG/PNG/WebP do 1,5 MB, samostatný neveřejný detail nálezu. Po uložení ihned možné shody.
- `/pripady/[id]`: veřejný detail, možné shody, žádost o ověření a explicitní simulace role nálezce s potvrzením/zamítnutím.
- `/moje-pripady`: vlastní případy, stav a žádosti; manuální uzavření a znovuotevření. Během čekající žádosti je ruční změna zablokovaná.
- `/jak-to-funguje`: vysvětlení a hranice dema. Patička umožňuje po potvrzení reset všech demo dat.

Zkuste Moje případy → Černý batoh → Tmavý studentský batoh → Tohle by mohlo být moje. Zadejte fiktivní ověřovací informaci, odešlete žádost, otevřete simulovanou roli nálezce a potvrďte či zamítněte nárok. Potvrzení uzavře nález i související vlastní ztrátu. Připravené dvojice jsou batohy (Anděl/Smíchov), klíče (Letná), sluchátka (Vinohrady) a peněženky (Vinohrady).

## Struktura

- `src/app`: stránky App Routeru, layout, globální styling s Tailwind importem.
- `src/components`: mapa, karty, formulář, veřejný detail a stav aplikace.
- `src/lib/types.ts`: veřejné a soukromé datové typy.
- `src/lib/repository.ts`: vyměnitelný adaptér localStorage a validace načítaných dat.
- `src/lib/seed.ts`: 14 realistických smyšlených dat; data jsou relativní k prvnímu spuštění/resetu.
- `src/lib/matching.ts`: kategorie, slovní překryv normalizovaného textu/názvu, Haversinova vzdálenost a čas. Skóre 0–100 vyjadřuje pouze podobnost. Práh je 58; jiné kategorie, shodný typ, vyřešené či velmi vzdálené/časově nepřípustné případy se nepárují.
- `tests`: testy párování včetně negativních případů.

## Mapový podklad

MapLibre používá veřejné rasterové dlaždice https://tile.openstreetmap.org/{z}/{x}/{y}.png s viditelnou atribucí © OpenStreetMap contributors. Klíč ani registrace nejsou potřeba. Dodržujte https://operations.osmfoundation.org/policies/tiles/ : pouze běžné interaktivní zobrazení, žádné hromadné stahování, prefetch nebo offline archivace. Prohlížeč posílá běžný Referer a respektuje cache. Komunitní služba nemá garanci dostupnosti; před reálným růstem vyberte vhodného poskytovatele nebo vlastní infrastrukturu. Mapa vyžaduje internet a WebGL. Při selhání zobrazí chybu; seznam zůstává dostupný.

## Omezení a další vývoj

Všechna data se ukládají do jednoho prohlížeče (klíč ztratil-nasel:v1). Přechod mezi localhost a 127.0.0.1 mění origin a tím úložiště. Data se nesdílejí mezi lidmi ani synchronně mezi kartami. Úložiště může být zablokované nebo plné; změny pak nejsou potvrzeny jako uložené.

Neveřejné detaily nejsou předávány veřejným kartám/mapě, ale localStorage není zabezpečené. Přepnutí role je pouze simulace, ne autentizace. Odpovědi rozhoduje člověk v simulované roli; žádné skutečné ověření ani automatické tvrzení o vlastnictví. Veřejné souřadnice jsou zaokrouhlené na 0,001 stupně a neoznačují úschovu ani živou polohu. Fotografie jsou veřejné a demo neprovádí automatickou anonymizaci. Používejte jen smyšlená data a obrázky bez soukromých detailů.

Před skutečným nasazením je potřeba backend, autentizace, serverové řízení přístupu a validace, bezpečné oddělené úložiště soukromých údajů, moderace, pravidla ochrany osobních údajů, bezpečný proces předání, audit a vhodný mapový hosting. Matching potřebuje vyhodnocení na reprezentativních datech. Neexistuje chat, e-mail, AI API ani platební služby.

## Ověření při předání

- TypeScript, ESLint bez varování, produkční build a 7 automatických testů matching algoritmu a přechodů žádostí.
- Funkční kontrola v integrovaném prohlížeči: načtení skutečných dlaždic mapy, mapová značka a náhled, kategorie, hledání, vytvoření ztráty i nálezu kliknutím do mapy, nabídka shody, validace chybějící polohy, zamítnutí i potvrzení nároku, propojení konkrétní vlastní ztráty, stav po reloadu, nepřítomnost soukromého detailu ve veřejném zobrazení a reset.
- Mobilní kontrola na 390 × 844: seznam, přepnutí mapy a zoom. Testovací změny byly po kontrole resetovány.
- npm audit --omit=dev: 0 zranitelností. Úplný audit hlásí 5 high nálezů v řetězci vývojového ESLint pluginu (fast-glob/micromatch/braces); registry zatím nenabízí opravené braces. Neprovádíme nekompatibilní downgrade Next.js lint konfigurace pomocí audit fix --force. Znovu prověřte při aktualizaci vývojových nástrojů.
- scripts/copy-map-worker.mjs kopíruje worker aktuálně nainstalovaného MapLibre do public/vendor při instalaci, spuštění a buildu. Tím se řeší načítání ESM workeru přes Next.js; generovaný soubor je ignorovaný Gitem i lintem.
- src/lib/claims.ts odděluje logiku žádostí: explicitní volba související vlastní ztráty, blokování duplicit, potvrzení i zamítnutí.
