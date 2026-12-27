import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, resolve, dirname } from "node:path";
import {
  allowed,
  root,
  folder,
  manifestName,
  digest,
  metadata,
  readArtifact,
} from "./artifact.mjs";
import takes from "./takes.json" with { type: "json" };
import { buildPlay } from "./play-build.mjs";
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

await mkdir(folder, { recursive: true });
const existing = await readdir(folder);
if (existing.length) await readArtifact();
const bundle = await build({
  envDir: false,
  define: { "import.meta.env.VITE_REVIEW": JSON.stringify("0") },
  resolve: { dedupe: ["react", "three"] },
  configFile: false,
  plugins: [thumbnails],
  root,
  publicDir: false,
  build: {
    outDir: folder,
    write: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        chunkFileNames: ({ name }) =>
          `assets/${name.replace(/[^\w-]/g, "-")}-[hash].js`,
      },
      onwarn(warning, report) {
        // This bundle runs entirely in the browser, including client components.
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.message.includes("use client")
        )
          return;
        report(warning);
      },
    },
  },
});
const files = new Map();
for (const output of bundle.output) {
  files.set(
    output.fileName,
    output.type === "asset" ? output.source : output.code,
  );
}
const samples = JSON.parse(
  await readFile(resolve(root, "../../public/piano-samples.json"), "utf8"),
);
const audio = resolve(root, "../../public/audio/salamander");
for (const [name, { sha256 }] of Object.entries(takes)) {
  const file = `${name}.mp3`;
  if (samples.baseUrl !== "/audio/salamander/" || samples.urls[name] !== file)
    throw Error(`Source inattendue pour ${name}`);
  const bytes = await readFile(resolve(audio, file));
  if (digest(bytes) !== sha256) throw Error(`Prise à revérifier pour ${name}`);
  files.set(`audio/salamander/${file}`, bytes);
}
const credit = await readFile(resolve(audio, "credits.txt"), "utf8");
if (!credit.includes("Alexander Holm") || !credit.includes("licenses/by/3.0/"))
  throw Error("Crédits Salamander à revérifier");
files.set(
  "audio/salamander/credits.txt",
  credit.replace(
    "Nine recordings distributed as MP3s by Tone.js, copied without modification.",
    "Yamaha C5 · Do3 (C3.mp3) et Do4 (C4.mp3)\nFichiers MP3 distribués par Tone.js et copiés sans modification.",
  ),
);
files.set(
  "credits/tone.txt",
  await readFile(resolve(root, "../../node_modules/tone/LICENSE.md")),
);
for (const name of [
  "fonts/Geist-OFL.txt",
  "fonts/sourceserif4-OFL.txt",
  "assets/lucide.txt",
]) {
  files.set(
    `credits/${basename(name)}`,
    await readFile(resolve(root, "../../docs/piano-v2", name)),
  );
}
files.set("jouer.html", await buildPlay());
const hashes = {};
for (const name of [...files.keys()].sort()) {
  if (!allowed(name)) throw Error(name);
  hashes[name] = digest(files.get(name));
}
const manifest = metadata(hashes);
for (const [name, data] of files) {
  const path = resolve(folder, name);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}
await writeFile(
  resolve(folder, manifestName),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`Préproduction V${manifest.version}`, manifest.id, folder);
