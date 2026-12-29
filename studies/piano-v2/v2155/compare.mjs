import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const data = async (name) =>
  JSON.parse(await readFile(new URL(name, import.meta.url), "utf8"));
const reference = (name) =>
  JSON.parse(
    execFileSync("git", ["show", "2a36f42:studies/piano-v2/v2154b/" + name], {
      cwd: import.meta.dirname,
      encoding: "utf8",
    }),
  );
const before = await data("before.json"),
  after = await data("after.json");
const round = (x) => Number(x.toFixed(3));
const spread = (a) => round(Math.max(...a) - Math.min(...a));
const shape = (rows) => rows.map(({ n, pcm, rate }) => ({ n, pcm, rate }));
assert.deepEqual(shape(before), shape(after));
assert.equal(before.length, 30);
const archived = reference("drift-final.json");
const updated = await data("drift-final.json");
const summary = (r) => ({
  voices: r.voices,
  contacts: r.contacts,
  over5: r.groups.filter((g) => g.spread > 5).length,
  maximum: r.maxSpread,
  signalSeconds: r.signalSeconds,
  scheduledSeconds: r.scheduleSeconds,
  absoluteP95: r.p95,
  medianShift: round(r.last - r.first),
  peakVoices: r.peak,
  peakPcm: r.pcm,
});
const results = {
  reference: summary(archived),
  current: summary(updated),
  denseMs: [
    reference("checks.json").dense.maxSignalMs,
    (await data("checks.json")).dense.maxSignalMs,
  ],
  groups: [],
};
for (let i = 0; i < 10; i++) {
  const a = before.slice(i * 3, i * 3 + 3),
    b = after.slice(i * 3, i * 3 + 3);
  const counts = (trace) =>
    trace.groups.filter((g, k) => Math.floor(k / 5) % 10 === i && g.spread > 5)
      .length;
  const gaps = (rows) => ({
    sourceMs: spread(rows.map((r) => r.when * 1000)),
    signalMs: spread(rows.map((r) => r.signal * 1000)),
    pcmEstimateMs: [0, 1, 2].map((j) =>
      spread(rows.map((r) => (r.when - r.target) * 1000 + r.pcm[j] / r.rate)),
    ),
  });
  const group = {
    notes: a.map((r) => r.n),
    before: gaps(a),
    after: gaps(b),
    beforeOver5: counts(archived),
    afterOver5: counts(updated),
  };
  results.groups.push(group);
  assert.equal(group.before.sourceMs, 0);
  assert(group.after.signalMs <= 5);
}
assert.equal(results.reference.over5, 61);
assert.equal(results.current.over5, 0);
assert.equal(updated.voices, archived.voices);
assert.equal(updated.maxScheduleErrorMs, 0);
await writeFile(
  new URL("comparison.json", import.meta.url),
  JSON.stringify(results, null, 2) + "\n",
);
console.table([results.reference, results.current]);
