# Ztratil–Našel — kontext projektu

## Kde jsme

Ztratil–Našel je česká aplikace pro hlášení ztracených a nalezených věcí a zvířat. V repozitáři je funkční webové demo v Next.js a TypeScriptu. Z mobilu i počítače se má dát nahlásit ztráta nebo nález, najít pravděpodobnou shodu a bezpečně se domluvit na předání.

- **Hotové demo.** Mapa a seznam hlášení, vyhledávání a filtry, formuláře ztráty a nálezu, možné shody a simulované potvrzení nebo zamítnutí žádosti. Je možné projít scénář s černým batohem z `README.md`.
- **Data dema.** Aplikace používá smyšlené případy a `localStorage` v jednom prohlížeči. Přepínání rolí slouží ukázce. Veřejné hlášení obsahuje přibližnou polohu. Poznávací detaily slouží ověření v rámci simulace. Pravidla pro data a testy jsou v `AGENTS.md`.
- **Školní specifikace.** Podklady jsou ve složce `Word specifikace/` jako DOCX a PDF. Pro plán vývoje vycházej z jejich aktuální verze.

## Návrh ve Figmě

Mobilní prototyp používá české UI a paletu Catppuccin Mocha. Ukazuje účty, hlášení, shody, chat a potvrzení předání oběma stranami. Úvod upřednostňuje akce „Ztratil jsem“ a „Našel jsem“. Mapa se v tomto návrhu používá při výběru místa. V současném webovém demu je mapa součástí úvodu a žádost o ověření má jiný průběh.

- [Mapa obrazovek a návazností](https://www.figma.com/design/48k6NvYSsXH0Ce2ywWwaqX?node-id=16-219)
- [Prototyp pro nepřihlášeného uživatele](https://www.figma.com/proto/48k6NvYSsXH0Ce2ywWwaqX?node-id=22-221&starting-point-node-id=22%3A221)

Pro implementaci schválené obrazovky použij `figma-design-to-code` a odkaz na konkrétní rám, pokud jsou Figma a skill v daném prostředí dostupné.

## Na co navázat

Nejdřív si společně vyberme jednu konkrétní cestu z prototypu. Porovnej ji s demem, vysvětli rozdíly a navrhni nejmenší změnu, kterou dokážeme projít na telefonu. Účty, chat a úložiště pro více uživatelů jsou další produktová a technická rozhodnutí. Rozsah té etapy si potvrdíme v samostatném zadání.

Při otázce „Co si o tom myslíš?“ vysvětli možnosti a doporuč jednu. Na požádání navrhni plán i způsob ověření. Po mém souhlasu přejdi k úpravám. Před předáním použij příkazy z `README.md` a `AGENTS.md`. V cloudovém Linuxu používej `npm`.
