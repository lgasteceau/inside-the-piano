import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { cases } from "./score.mjs";
const r = JSON.parse(
  await readFile(new URL("./drift-final.json", import.meta.url)),
);
const score = cases[1];
const first = score.events[0].at;
const expected = score.events
  .filter((_, i) => i % 3 === 0)
  .map((e) => e.at - first);
expected.push(score.length);
assert.equal(r.groups.length, expected.length);
assert.equal(r.voices, r.groups.length * 3);
assert(r.pcm <= 64 * 2 ** 20);
const byRegister = new Map();
for (const [i, g] of r.groups.entries()) {
  assert(Math.abs((g.when - r.groups[0].when) * 1000 - expected[i]) < 0.001);
  const notes =
    i === expected.length - 1
      ? score.events.slice(0, 3)
      : score.events.slice(i * 3, i * 3 + 3);
  const key = notes.map((e) => e.n).join(" ");
  const v = byRegister.get(key) ?? { played: 0, above5: 0, max: 0 };
  v.played++;
  v.above5 += Number(g.spread > 5);
  v.max = Math.max(v.max, g.spread);
  byRegister.set(key, v);
}
console.table(Object.fromEntries(byRegister));
console.log({
  above5: r.groups.filter((g) => g.spread > 5).length,
  medianShiftMs: r.last - r.first,
  deadlineErrorMs: (r.scheduleSeconds - score.length / 1000) * 1000,
  signalErrorMs: (r.signalSeconds - score.length / 1000) * 1000,
  MiB: [r.pcm, r.pcmWithIncoming, r.full].map((v) => (v / 2 ** 20).toFixed(2)),
});
