import {
  browser,
  setup,
  click,
  wait,
  quiet,
  file,
  spread,
} from "./harness.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

// Isolate the exceptional group in the archived trace. Repeat only the three
// timing probes on a muted bus, alternating common and compensated starts.
try {
  const p = await setup(1000, 680);
  await p.selectOption("#case", "1");
  await p.fill("#seek", "98000");
  await click(p, "run");
  await wait(p, 98900);
  await click(p, "run");
  await quiet(p);
  const rows = await p.evaluate(async () => {
    const { trace, engine } = labProbe;
    const jobs = trace.starts.filter((j) => !j.offset).slice(-3);
    const begin = sources.length,
      ctx = engine.ctx;
    const sink = ctx.createGain();
    sink.gain.value = 0;
    sink.connect(ctx.destination);
    const base = ctx.currentTime + 0.25;
    for (let i = 0; i < 60; i++) {
      const target = base + 0.12 * i;
      for (const j of jobs) {
        const src = ctx.createBufferSource();
        src.buffer = engine.bank.get(j.n);
        src.playbackRate.value = j.rate;
        src.connect(sink);
        src.start(
          i % 2
            ? Math.round((target - j.lead) * ctx.sampleRate) / ctx.sampleRate
            : target,
          0,
        );
        src.stop(target + 0.06);
      }
    }
    await new Promise((r) => setTimeout(r, 7900));
    sink.disconnect();
    return { notes: jobs.map((j) => j.n), probes: sources.slice(begin) };
  });
  assert.deepEqual(rows.notes, [48, 78, 108]);
  assert.equal(rows.probes.length, 180);
  assert(rows.probes.every((s) => Number.isFinite(s.signal) && s.ended));
  const result = { notes: rows.notes, common: [], corrected: [] };
  for (let i = 0; i < 60; i++)
    result[i % 2 ? "corrected" : "common"].push(
      spread(rows.probes.slice(i * 3, i * 3 + 3).map((s) => s.signal)),
    );
  console.log(result);
  await writeFile(
    file("boundary.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  assert(Math.max(...result.corrected) <= 5);
} finally {
  await browser.close();
}
