# Ztratil–Našel: pravidla vývoje

- Zachovejte Next.js App Router, TypeScript strict a české UI. Používejte npm.cmd na Windows.
- Veřejný typ PublicCase nikdy nerozšiřujte o ověřovací tajemství. PrivateDetail a odpovědi žadatelů patří pouze do explicitní simulace role nálezce.
- Demo nemá autentizaci ani bezpečné úložiště. Nikdy nezaměňujte simulaci za skutečné ověření vlastnictví. Používejte jen smyšlené údaje.
- Přístup k datům je v src/lib/repository.ts; UI nesmí volat localStorage přímo. Matching je samostatný modul.
- MapLibre importujte pouze z klientského komponentu načítaného dynamic se ssr:false. Udržujte úklid map a ResizeObserver.
- Ukládejte pouze přibližné souřadnice. Nevystavujte polohu úschovy nálezů. Zachovejte viditelnou atribuci a politiku mapových dlaždic.
- Přidávejte smysluplné testy změn matching algoritmu a přechodů stavů. Před předáním spusťte npm.cmd run typecheck, npm.cmd run lint, npm.cmd test a npm.cmd run build.
- Nevytvářejte účty, AI integrace, platby ani backend bez nového zadání.
- Zachovávejte přístupnost formulářů, fokus modálních dialogů a responzivní přepínač mapy/seznamu. Nezhoršujte hlášení chyb úložiště.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
