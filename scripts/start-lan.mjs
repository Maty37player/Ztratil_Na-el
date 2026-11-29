import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { networkInterfaces } from "node:os";

const config = ".env.zn-local";
if (existsSync(config)) process.loadEnvFile(config);
const franta = process.env.ZN_FRANTA_PASSWORD;
const honza = process.env.ZN_HONZA_PASSWORD;
if (
  !franta ||
  !honza ||
  franta.length < 16 ||
  honza.length < 16 ||
  franta === honza
) {
  console.error(
    "Nejdřív spusť npm.cmd run setup:lan a zkontroluj různá hesla obou účtů v .env.zn-local.",
  );
  process.exit(1);
}
if (!existsSync(".next/BUILD_ID")) {
  console.error("Nejdřív spusť npm.cmd run build.");
  process.exit(1);
}
const port = process.env.ZN_PORT || "3107";
const args = process.argv.slice(2);
const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    (network) =>
      network?.family === "IPv4" &&
      !network.internal &&
      !network.address.startsWith("169.254."),
  );
for (const address of addresses)
  console.log(`Adresa pro druhé zařízení: http://${address.address}:${port}`);
const processHandle = spawn(
  process.execPath,
  [next, "start", "--hostname", "0.0.0.0", "--port", port, ...args],
  { stdio: "inherit" },
);
processHandle.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
processHandle.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
