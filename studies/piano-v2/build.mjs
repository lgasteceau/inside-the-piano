import { copyFile, mkdir, readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { build } from "vite";

// Derive lightweight thumbnails at build time from the authorised D renders.
// The procedural scene never consumes these images.
const thumbnails = {
  name: "piano-illustrations",
  enforce: "pre",
  async load(id) {
    if (!id.includes("?piano-thumbnail")) return;
    const file = id.split("?")[0];
    const tag = basename(file, ".png");
    const still = ["photod-open", "photod-closed"].includes(tag);
    const source = await sharp(file)
      .resize({ width: still ? 1440 : 960, withoutEnlargement: true })
      .webp({ quality: 89, effort: 5 })
      .toBuffer();
    const ref = this.emitFile({ type: "asset", name: `${tag}.webp`, source });
    return `export default import.meta.ROLLUP_FILE_URL_${ref}`;
  },
};

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = resolve(
  process.env.PIANO_DIST || resolve(root, "../../build/piano-v221"),
);
await build({
  resolve: { dedupe: ["react", "three"] },
  configFile: false,
  plugins: [thumbnails],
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

const licenses = resolve(outDir, "credits");
await mkdir(licenses, { recursive: true });
for (const name of [
  "fonts/Geist-OFL.txt",
  "fonts/sourceserif4-OFL.txt",
  "assets/lucide.txt",
]) {
  await copyFile(
    resolve(root, "../../docs/piano-v2", name),
    resolve(licenses, name.split("/").at(-1)),
  );
}
