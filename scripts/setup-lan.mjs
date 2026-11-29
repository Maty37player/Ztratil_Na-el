import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const config = ".env.zn-local";
try {
  const password = () => randomBytes(18).toString("base64url");
  writeFileSync(
    config,
    [
      `ZN_FRANTA_PASSWORD=${password()}`,
      `ZN_HONZA_PASSWORD=${password()}`,
      "",
    ].join("\n"),
    { flag: "wx", mode: 0o600 },
  );
  console.log(
    `Testovací účty franta a honza byly připraveny. Hesla najdeš v místním souboru ${config}.`,
  );
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(
    `Místní nastavení ${config} už existuje. Přihlašovací údaje zůstaly zachované.`,
  );
}
