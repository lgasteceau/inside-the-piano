import { fileURLToPath } from "node:url";
import { build } from "vite";
import { copyFile, mkdir } from "node:fs/promises";
const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = fileURLToPath(new URL("../../build/registers", import.meta.url));
await build({ root, publicDir: false, build: { outDir, emptyOutDir: false } });
await mkdir(outDir + "/credits", { recursive: true });
for (const f of ["Geist-OFL", "sourceserif4-OFL", "Inter-LICENSE"])
  await copyFile(
    root + "../../docs/piano-v2/fonts/" + f + ".txt",
    outDir + "/credits/" + f + ".txt",
  );
