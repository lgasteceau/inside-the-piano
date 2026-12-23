import assert from "node:assert/strict";
import {
  copyFile,
  readFile,
  realpath,
  stat,
  writeFile,
} from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { collect } from "./results.mjs";

process.umask(0o077);
const work = await realpath(process.argv[2]);
const root = fileURLToPath(new URL("../../", import.meta.url));
assert(
  relative(root, work).startsWith(".."),
  "Store the private gallery outside Git",
);
const review = join(work, "review");
const { proof, errors } = JSON.parse(
  await readFile(join(work, "films", "films.json"), "utf8"),
);
assert.deepEqual(errors, []);
assert.equal(proof.length, 5);
const reels = [];
for (const { context, shots, ...item } of proof) {
  const { id, bytes, count, paired, pair } = item;
  const film = join(work, "films", `${id}.webm`);
  assert.equal((await stat(film)).size, bytes);
  if (pair) assert.equal(count, paired);
  await copyFile(film, join(review, `${id}.webm`));
  await copyFile(join(work, "films", `${id}.jpg`), join(review, `${id}.jpg`));
  reels.push(item);
}
const { device, timings, sampling } = await collect(work);
const data = { reels, device, timings, sampling };
await writeFile(
  join(review, "reels.js"),
  `window.movies=${JSON.stringify(data)}\n`,
  { mode: 0o600 },
);
for (const f of ["films.html", "films.js", "films.css"])
  await copyFile(
    fileURLToPath(new URL(`./review/${f}`, import.meta.url)),
    join(review, f),
  );
console.log("5 films, 10 GPU runs per version, 11 temporal comparisons");
