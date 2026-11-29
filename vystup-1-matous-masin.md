# Ztratil–Našel — výstup 1 — Matouš Mašín

## Co jsem udělal

1. Připravil jsem formuláře **Ztratil jsem** a **Našel jsem**. Uživatel vyplní údaje, datum a přibližnou oblast v Praze. Doplnil jsem kontrolu povinných polí. Oba formuláře prošly zkouškou od otevření po zveřejnění a automatický test ověřil, že prázdný veřejný popis se neuloží.
2. Připravil jsem pražskou mapu a seznam hlášení s vyhledáváním a filtry. Na telefonu se dá mezi mapou a seznamem přepínat. V prohlížeči se ověřilo nalezení ztráty přes vyhledávání a filtr, její značka na mapě i přepnutí zobrazení při šířce 390 px.
3. Podílel jsem se na pravidlech párování a připravil jsem zobrazení důvodů shody. U dvojice Samsung Galaxy A52 se po zveřejnění i v detailu zobrazily důvody „Společné označení modelu A52“ a „Přibližné oblasti se překrývají“. Samsung Galaxy A53 se ke ztrátě A52 nenabídl.
4. Společně jsme prošli postup člověka, který věc ztratil, i nálezce. Čelenka a čepice na stejném místě se nespárovaly. U telefonu se shoda nabídla i v případě, kdy model uvedl jen jeden z nás.

## Ukázka na jednom počítači

1. Stáhněte [školní vydání výstupu 1](https://github.com/Maty37player/Ztratil_Na-el/tree/vystup-1.1) a na Windows s Node.js 22.13+ spusťte `Spustit-pro-dva.cmd`. Otevřete `http://localhost:3107` ve dvou kartách a přihlaste účty `honza` a `franta`. Spouštěč připraví místní hesla v `.env.zn-local`.
2. Jako Honza zvolte **Našel jsem** a jako Franta **Ztratil jsem**. V obou případech zadejte **Samsung Galaxy A52**, kategorii **Elektronika** a například popis „Černý telefon v průhledném krytu“. Zvolte **Anděl, Praha 5**, oblast 250 m a stejné datum. K nálezu přidejte smyšlený neveřejný poznávací detail.
3. Po zveřejnění druhého hlášení si pod nadpisem **Možné shody** přečtěte důvody u nabídnuté dvojice. Odkaz **Otevřít moje hlášení** vede na detail. Na **Nástěnce** vyhledejte `Samsung Galaxy A52`, přepněte filtr **Ztraceno** nebo **Nalezeno** a ukažte odpovídající značku na mapě.

Ověření obou formulářů, mapy, seznamu, filtrů a důvodů shody proběhlo na [vývojovém commitu `22f199765c74738a6a0c5277de91909a018fea19`](https://github.com/Maty37player/ztratil_nasel_dev/commit/22f199765c74738a6a0c5277de91909a018fea19).
