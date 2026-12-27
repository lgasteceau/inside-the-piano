import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import manifest from "./prises.json" with { type: "json" };
export const here = fileURLToPath(new URL(".", import.meta.url));
export const lab = join(here, "../../build/acoustique-v2101");
export const report = join(lab, "mesures.json");
export const digest = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
export const catalogueId = digest(JSON.stringify(manifest));
export const entries = manifest.notes.flatMap((note) =>
  ["flac", "m4a", "mp3"]
    .filter((kind) => note[kind])
    .map((kind) => {
      const item = note[kind];
      const id = `${note.key}-${kind}`;
      const filename = kind === "mp3" ? "C4.mp3" : `${note.key}v8.${kind}`;
      if (
        filename !== item.file ||
        !/^(?:A0|C[34]|A5)v8\.(?:flac|m4a)$|^C4\.mp3$/.test(filename)
      )
        throw Error(id);
      const path =
        kind === "mp3"
          ? join(here, "../../public/audio/salamander", filename)
          : join(lab, "prives", filename);
      return { id, kind, filename, path, midi: note.midi, ...item };
    }),
);
export function verified(entry) {
  const stat = lstatSync(entry.path);
  if (!stat.isFile() || stat.size !== entry.bytes)
    throw Error(`Taille de la prise incorrecte · ${entry.id}`);
  const bytes = readFileSync(entry.path);
  if (digest(bytes) !== entry.sha256)
    throw Error(`Prise différente du manifeste · ${entry.id}`);
  return bytes;
}
