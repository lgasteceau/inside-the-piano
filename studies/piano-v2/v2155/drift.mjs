import {
  browser,
  setup,
  click,
  quiet,
  ms,
  spread,
  file,
  report,
  errors,
} from "./harness.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
try {
  const p = await setup(1200, 780);
  await p.selectOption("#case", "1");
  await click(p, "pass");
  await click(p, "repeat");
  const begin = Date.now();
  for (let i = 0; i < 70; i++) {
    await p.waitForTimeout(i === 59 ? 6000 : 5000);
    const v = await p.evaluate(() => [
      document.querySelector("#state").textContent,
      labProbe.trace.starts.length,
      sources.filter((s) => s.signal).length,
      labProbe.engine.bank.bytes,
      labProbe.player.peak,
    ]);
    console.log(Math.round((Date.now() - begin) / 1000), v);
    if (v[0] !== "Lecture" || v[2] >= 453) break;
  }
  await click(p, "halt");
  await quiet(p);
  const snap = await p.evaluate(() => {
    const { trace, engine, player } = labProbe;
    return {
      starts: trace.starts,
      sources,
      frames: trace.frames.filter((f) => f.hits.length),
      fallback: trace.fallback,
      peak: player.peak,
      pcm: engine.bank.peak,
      evictions: engine.bank.evictions,
      reads: engine.bank.reads,
      hz: engine.ctx.sampleRate,
      roots: player.lengths.size,
      pcmWithIncoming: window.pcmPeak,
      full: window.decoded.slice(0, 30).reduce((a, b) => a + b, 0),
      decoded: window.decoded.length,
    };
  });
  const { starts, sources, frames, ...stats } = snap;
  console.log(stats);
  assert(starts.length >= 453 && starts.length % 3 === 0);
  // The polling interval may include extra groups after the first loop boundary.
  const tail = starts.length - 453;
  starts.length = 453;
  sources.length = 453;
  const groups = [];
  for (let i = 0; i < starts.length; i += 3) {
    const rows = starts.slice(i, i + 3),
      signals = sources.slice(i, i + 3).map((v) => v.signal);
    assert(signals.every(Number.isFinite));
    assert.equal(new Set(rows.map((v) => v.n)).size, 3);
    assert.equal(spread(rows.map((v) => v.target)), 0);
    const when = rows[0].target;
    const sourceSpread = spread(rows.map((v) => v.when));
    const maxError = ms(
      Math.max(...signals.map((t) => Math.abs(t - when) * 1000)),
    );
    const f = frames.find(
      (f) =>
        f.now >= when * 1000 - 1 &&
        f.now < when * 1000 + 100 &&
        rows.every((r) => f.hits.includes(r.n)),
    );
    groups.push({
      when,
      sourceSpread,
      maxError,
      spread: spread(signals),
      signal: signals[0],
      delta: f ? ms(f.now - 1000 * signals[0]) : null,
    });
  }
  assert.equal(starts.at(-1).turn, 1);
  assert.equal(starts.at(-1).at, starts[2].at);
  const median = (a) => {
    a.sort((x, y) => x - y);
    return ms((a[4] + a[5]) / 2);
  };
  const valid = groups.filter((g) => g.delta !== null);
  const abs = valid.map((g) => Math.abs(g.delta)).sort((a, b) => a - b);
  const info = {
    chrome: report.chrome,
    ...stats,
    extraVoicesAfterWindow: tail,
    rounds: groups.length,
    voices: sources.length,
    contacts: valid.length,
    over5: groups.filter((g) => g.spread > 5).length,
    maxSourceSpread: Math.max(...groups.map((g) => g.sourceSpread)),
    maxError: Math.max(...groups.map((g) => g.maxError)),
    maxSpread: Math.max(...groups.map((x) => x.spread)),
    p95: abs[Math.ceil(abs.length * 0.95) - 1],
    maxScheduleErrorMs: Math.max(
      ...groups.map((g, i) =>
        ms(
          Math.abs(
            (g.when - groups[0].when) * 1000 - i * 2000 - (i === 150 ? 60 : 0),
          ),
        ),
      ),
    ),
    scheduleSeconds: ms(groups.at(-1).when - groups[0].when),
    signalSeconds: ms(groups.at(-1).signal - groups[0].signal),
    first: median(valid.slice(0, 10).map((g) => g.delta)),
    last: median(valid.slice(-10).map((g) => g.delta)),
  };
  console.log(info);
  assert.deepEqual(errors, []);
  await writeFile(
    file("drift-final.json"),
    JSON.stringify({ ...info, groups }, null, 2) + "\n",
  );
  assert.equal(info.over5, 0);
} finally {
  await browser.close();
}
