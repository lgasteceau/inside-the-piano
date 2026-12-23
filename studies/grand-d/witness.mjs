import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { identical, save } from "./browser.mjs";

// Run against the two private capture folders, never a Timeline registry.
// The interactive toolbar changed, so only the 16 clean views can have
// identical full-frame hashes. All 19 projections must still be identical.
const [baseline, proof] = process.argv.slice(2);
const load = async (path) =>
  JSON.parse(await readFile(join(path, "captures.json"), "utf8"));
const [{ series: frozen }, { series: shots }] = await Promise.all([
  load(baseline),
  load(proof),
]);
const result = [];
for (const { id, images } of shots) {
  const before = frozen
    .find((row) => row.id === id)
    .images.find((i) => i.version === "C");
  const witness = images.find((i) => i.version === "C");
  const { orientation, ...camera } = witness.pose;
  assert.equal(orientation.length, 4);
  identical(before.pose, camera, `Original camera moved for ${id}`);
  const frame = { id, camera: true };
  if (new URLSearchParams(before.query).has("capture")) {
    const a = await readFile(join(baseline, before.path)),
      b = await readFile(join(proof, witness.path));
    assert(a.equals(b), `${id} altered the C image`);
    frame.identicalSha256 = createHash("sha256").update(b).digest("hex");
  }
  result.push(frame);
}
assert.equal(result.length, 19);
assert.equal(result.filter((s) => s.identicalSha256).length, 16);
await save(proof, "witness.json", result);
console.log("19 identical camera records, 16 unchanged C PNG files");
