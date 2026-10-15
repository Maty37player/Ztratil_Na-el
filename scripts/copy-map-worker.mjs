// Serve the matching MapLibre ESM worker locally; bundler-relative URLs are unreliable.
import { mkdir, copyFile } from "node:fs/promises";
await mkdir(new URL("../public/vendor/", import.meta.url), { recursive: true });
await copyFile(
  new URL(
    "../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
    import.meta.url,
  ),
  new URL("../public/vendor/maplibre-gl-worker.mjs", import.meta.url),
);
