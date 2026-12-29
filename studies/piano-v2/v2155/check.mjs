import {
  browser,
  setup,
  click,
  wait,
  quiet,
  ms,
  spread,
  file,
  errors,
  report,
} from "./harness.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const out = { chrome: report.chrome };
const read = async (p) =>
  p.evaluate(() => ({
    starts: labProbe.trace.starts,
    signals: sources.map((x) => x.signal),
    loads: labProbe.trace.loads,
    peak: labProbe.player.peak,
    bytes: labProbe.engine.bank.peak,
    reads: labProbe.engine.bank.reads,
    state: document.querySelector("#state").textContent,
  }));
try {
  const p = await setup(1366, 880);
  await p.selectOption("#case", "2");
  await click(p, "run");
  await wait(p, 150);
  await p.screenshot({ path: file("desktop.jpg").pathname });
  await p.waitForFunction(
    () => document.querySelector("#state").textContent === "Fin",
    null,
    { timeout: 13000 },
  );
  await quiet(p);
  const dense = await read(p);
  assert.equal(dense.starts.length, 96);
  assert(dense.signals.every(Number.isFinite));
  assert.equal(dense.peak, 12);
  const groups = Array.from({ length: 8 }, (_, i) =>
    dense.starts.slice(i * 12, i * 12 + 12),
  );
  for (const g of groups) {
    assert.equal(new Set(g.map((v) => v.n)).size, 12);
    assert.equal(spread(g.map((v) => v.target)), 0);
  }
  out.dense = {
    count: dense.starts.length,
    peak: dense.peak,
    pcm: dense.bytes,
    reads: dense.reads,
    coldMs: ms(dense.loads[0].ms),
    maxSignalMs: Math.max(
      ...groups.map((_, i) => spread(dense.signals.slice(i * 12, i * 12 + 12))),
    ),
  };
  assert(out.dense.maxSignalMs <= 5);
  await click(p, "run");
  await wait(p, 180);
  await click(p, "run");
  await quiet(p);
  const warm = await read(p);
  assert.equal(warm.starts.length, 108);
  assert.equal(warm.reads, dense.reads);
  out.dense.warmMs = ms(warm.loads.at(-1).ms);
  await p.selectOption("#case", "0");
  await click(p, "pass");
  await p.selectOption("#first", "1");
  await p.selectOption("#last", "1");
  await click(p, "repeat");
  await wait(p, 1200);
  await click(p, "run");
  await quiet(p);
  const pickup = await read(p);
  const entry = pickup.starts.slice(108);
  assert.deepEqual(
    entry.map((e) => e.n),
    [60, 65, 69],
  );
  assert.deepEqual(
    entry.map((e) => e.offset > 0),
    [true, true, false],
  );
  const t = await p.inputValue("#seek");
  await click(p, "e");
  await p.waitForTimeout(450);
  assert.equal(await p.inputValue("#seek"), t);
  await p.selectOption("#rate", "0.5");
  await click(p, "run");
  await wait(p, +t + 170);
  await p.selectOption("#rate", "0.75");
  await wait(p, +t + 420);
  await click(p, "halt");
  await quiet(p);
  const resumed = await read(p);
  assert(resumed.starts.slice(111).some((e) => e.n === 60 && e.offset > 1));
  assert.equal(await p.getAttribute("#pedal", "aria-pressed"), "false");
  out.pickup = {
    entry: entry.map((e) => [e.n, ms(e.offset)]),
    pauseMs: +t,
    resumed: resumed.starts.slice(111).map((e) => [e.n, ms(e.offset)]),
  };
  await p.close();
  const m = await setup(390, 844);
  await m.route("**/60.m4a", (r) => r.fulfill({ status: 404 }));
  await click(m, "run");
  await m.waitForFunction(
    () => document.querySelector("#run").textContent === "Réessayer",
  );
  assert.equal((await read(m)).starts.length, 0);
  await m.unroute("**/60.m4a");
  await click(m, "run");
  await wait(m, 850);
  await click(m, "run");
  await quiet(m);
  await m.screenshot({ path: file("mobile.jpg").pathname });
  assert.equal(
    await m.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await m.selectOption("#case", "1");
  await m.fill("#seek", "256000");
  assert.equal(await m.inputValue("#seek"), "256000");
  await click(m, "run");
  await wait(m, 256850);
  await click(m, "halt");
  await quiet(m);
  const seek = await read(m);
  out.seek = {
    target: 256000,
    attacks: seek.starts.filter((e) => ms(e.at) === 256560).length,
    pcm: seek.bytes,
  };
  assert.equal(out.seek.attacks, 3);
  await click(m, "library");
  await m.route("**/*.m4a", async (r) => {
    await new Promise((ok) => setTimeout(ok, 800));
    await r.continue();
  });
  await click(m, "run");
  await click(m, "halt");
  await m.waitForTimeout(950);
  await quiet(m);
  assert.equal((await read(m)).starts.length, seek.starts.length);
  assert.deepEqual(errors, []);
  console.log(out);
  await writeFile(file("checks.json"), JSON.stringify(out, null, 2) + "\n");
} finally {
  await browser.close();
}
