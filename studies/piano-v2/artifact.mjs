import { createHash } from "node:crypto";
import { readFile, lstat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import release from "./release.json" with { type: "json" };

export const root = fileURLToPath(new URL(".", import.meta.url));
export const folder = resolve(
  process.env.PIANO_DIST ||
    resolve(root, `../../build/piano-v${release.version.replaceAll(".", "")}`),
);
export const manifestName = "preproduction.json";
export const digest = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
export const metadata = (files) => ({
  version: release.version,
  environment: "preproduction",
  id: digest(JSON.stringify(files)).slice(0, 16),
  files,
});

export function allowed(name) {
  return (
    name === "index.html" ||
    name === "jouer.html" ||
    /^assets\/[\w-]+\.(css|js|woff2|webp)$/.test(name) ||
    /^audio\/salamander\/(C[34]\.mp3|credits\.txt)$/.test(name) ||
    /^credits\/(Geist-OFL|sourceserif4-OFL|lucide|tone)\.txt$/.test(name)
  );
}

// Only serve the verified in-memory build. A rebuild cannot replace a
// running preview's chunks or expose files left in the output directory.
export async function readArtifact(reference = false) {
  const prior =
    reference === "2.17.0"
      ? { version: "2.17.0", id: "80d65f974b28f3cd" }
      : reference === "2.14.2"
        ? { version: "2.14.2", id: "5ba00ad60f5d7b9a" }
        : reference === "2.14.1"
          ? { version: "2.14.1", id: "ffd59ccd18e676b0" }
          : reference
            ? { version: "2.14.0", id: "ef08e8dcfd456ea9" }
            : null;
  const dist = prior
    ? resolve(root, `../../build/piano-v${prior.version.replaceAll(".", "")}`)
    : folder;
  const bytes = await readFile(resolve(dist, manifestName));
  const manifest = JSON.parse(bytes);
  if (
    manifest.version !== (prior?.version ?? release.version) ||
    (prior && manifest.id !== prior.id) ||
    manifest.environment !== "preproduction" ||
    manifest.id !== metadata(manifest.files).id
  )
    throw Error(
      "Version de préproduction incompatible. Relancer npm run build:v2.",
    );
  const files = new Map([[manifestName, bytes]]);
  for (const [name, hash] of Object.entries(manifest.files)) {
    if (!allowed(name)) throw Error(`Ressource hors périmètre : ${name}`);
    const path = resolve(dist, name);
    if (!(await lstat(path)).isFile()) throw Error(name);
    const data = await readFile(path);
    if (digest(data) !== hash) throw Error(`Ressource modifiée : ${name}`);
    files.set(name, data);
  }
  return { manifest, files };
}
