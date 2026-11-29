# Ztratil–Našel — výstup 1 — Štěpán Juřena

## Co jsem udělal

1. Navrhl jsem, jaké údaje hlášení potřebuje, a rozdělil je na veřejnou a neveřejnou část. Automatický test ověřil, že se neveřejný poznávací detail neobjeví ve veřejném výpisu a že druhý účet nemůže upravit cizí hlášení.
2. Připravil jsem smyšlená hlášení a scénáře pro zkoušky párování a neplatných vstupů. Sada lokálního dema obsahuje 14 hlášení a ověření našlo všechny čtyři připravené dvojice v obou směrech.
3. Společně jsme vyzkoušeli ztrátu i nález z obou stran a zaznamenali, kdy aplikace shodu nabídla a kdy ji vyřadila.

## Datový návrh

- **Veřejné hlášení** obsahuje typ (ztráta nebo nález), název, kategorii, popis, datum, stav, přibližnou oblast a volitelnou fotografii.
- **Neveřejný poznávací detail** patří k nálezu přes jeho identifikátor. Ve sdíleném režimu je přístupný z účtu nálezce. V lokálním demu slouží k předvedení simulované role nálezce.
- **Uložení.** Lokální demo uchovává hlášení v prohlížeči. Režim pro dva testovací účty ukládá údaje ve společné databázi SQLite a váže hlášení na účet, který je vložil.

## Protokol zkoušek párování

| Zkouška | Očekávaný výsledek | Skutečný výsledek |
| --- | --- | --- |
| Čelenka a čepice na stejném místě | Bez shody | Bez shody při společné ruční zkoušce i v automatickém testu. |
| Obecný popis telefonu a hlášení doplněné o model | Nabídnout možnou shodu | Shoda se nabídla při společné ruční zkoušce i v automatickém testu. |
| Čtyři připravené dvojice ve 14 smyšlených hlášeních | Najít všechny čtyři dvojice | Všechny čtyři nalezeny v obou směrech v automatickém testu. |
| Samsung Galaxy A52 proti A52 | Nabídnout shodu a vysvětlit ji | Shoda se zobrazila s důvody v prohlížeči i při automatické kontrole. |
| Samsung Galaxy A52 proti A53 | Bez shody | Po úpravě bez shody v lokálním i sdíleném režimu. Sdílený režim ověřen také v prohlížeči. |
| AirPods Pro 2. generace proti 3. generaci | Bez shody | Po úpravě bez shody v obou režimech v automatickém testu. |
| Černý a červený batoh stejného typu | Bez shody | Po úpravě bez shody v obou režimech v automatickém testu. |

Na [ověřené vývojové verzi](https://github.com/Maty37player/ztratil_nasel_dev/tree/22f199765c74738a6a0c5277de91909a018fea19) prošel TypeScript, ESLint, produkční sestavení a všech 19 automatických testů. Ruční zkoušky obou členů jsou doložené jejich zápisem z 29. 11. 2026.
