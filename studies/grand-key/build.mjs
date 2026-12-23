import { copyFile, mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = resolve(
  process.env.KEY_DIST || resolve(root, "../../build/grand-key"),
);
await build({
  configFile: false,
  root,
  publicDir: false,
  build: { outDir, emptyOutDir: false, assetsInlineLimit: 0 },
});
const samples = JSON.parse(
  await readFile(resolve(root, "../../public/piano-samples.json")),
);
const folder = resolve(outDir, "audio/salamander");
await mkdir(folder, { recursive: true });
for (const name of [...Object.values(samples.urls), "credits.txt"])
  await copyFile(
    resolve(root, "../../public/audio/salamander", name),
    resolve(folder, name),
  );
