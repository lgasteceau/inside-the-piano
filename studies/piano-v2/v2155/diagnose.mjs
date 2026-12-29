import { browser, setup, click, wait, quiet, ms, file } from "./harness.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
try {
  const page = await setup(1000, 680);
  await page.selectOption("#case", "1");
  const samples = [];
  for (let i = 0; i < 10; i++) {
    await page.fill("#seek", String(i * 10000));
    await click(page, "run");
    await wait(page, i * 10000 + 840);
    await click(page, "run");
    await quiet(page);
    const rows = await page.evaluate(() => {
      const { trace, engine } = labProbe;
      const onset = (buf, threshold) => {
        let first = Infinity;
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
          const k = buf
            .getChannelData(ch)
            .subarray(0, 4800)
            .findIndex((v) => Math.abs(v) >= threshold);
          if (k >= 0) first = Math.min(first, k);
        }
        return (first / buf.sampleRate) * 1000;
      };
      return trace.starts
        .map((v, k) => ({ ...v, signal: sources[k].signal }))
        .filter((v) => v.offset === 0)
        .slice(-3)
        .map((v) => {
          const b = engine.bank.buffers.get(v.n);
          return {
            n: v.n,
            calibrated: v.target !== undefined,
            target: v.target ?? v.when,
            when: v.when,
            signal: v.signal,
            rate: v.rate,
            pcm: [0.0005, 0.001, 0.002].map((x) => onset(b, x)),
          };
        });
    });
    assert(
      rows.every((r) => r.calibrated !== process.argv.includes("--baseline")),
    );
    samples.push(...rows.map(({ calibrated, ...row }) => row));
    console.log(
      rows.map((r) => [
        r.n,
        ...r.pcm.map(ms),
        ms((r.signal - r.when) * 1000),
        ms((r.when - r.target) * 1000),
      ]),
    );
  }
  assert.equal(new Set(samples.map((x) => x.n)).size, 30);
  await writeFile(
    file(process.argv.includes("--baseline") ? "before.json" : "after.json"),
    JSON.stringify(samples, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
