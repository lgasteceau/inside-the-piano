import { browser, setup, click, wait, spread, quiet, ms } from "./harness.mjs";
import assert from "node:assert/strict";
try {
  const page = await setup(1000, 680);
  await page.selectOption("#case", "1");
  for (let i = 0; i < 2; i++) {
    await page.fill("#seek", "80000");
    await click(page, "run");
    await wait(page, 80800);
    await click(page, "run");
    await quiet(page);
    const hits = await page.evaluate(() =>
      sources.filter((s) => !s.offset).slice(-3),
    );
    assert.equal(hits.length, 3);
    const gap = spread(hits.map((h) => h.signal));
    console.log({
      gap,
      offsets: hits.map((h) => ms(1000 * (h.signal - h.when))),
    });
    if (!process.argv.includes("--diagnose"))
      assert(gap <= 5, "Dispersion > 5 ms");
  }
} finally {
  await browser.close();
}
