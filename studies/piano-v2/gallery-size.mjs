import { launch, devices, pageFor, home } from "./browser.mjs";
import assert from "node:assert/strict";
const browser = await launch(),
  errors = [];
try {
  for (const k of ["desktop", "pc", "tablet", "mobile", "small"]) {
    const p = await pageFor(browser, { ...devices[k], dpr: 1 }, errors, {
      reducedMotion: "reduce",
    });
    await p.goto(home + "?mode=comprendre&visite=premiere");
    await p.waitForSelector(".discovery img");
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((x) => x.decode()));
    });
    const measure = () =>
      p.evaluate(() => {
        const rows = [...document.querySelectorAll(".lesson-list button")];
        const height = (selector) =>
          Math.max(
            ...rows.map((e) => {
              const el = e.querySelector(selector);
              return Math.round(
                el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight),
              );
            }),
          );
        return [
          rows[0].querySelector(".still img").getBoundingClientRect().width,
          height("strong"),
          height(".question"),
          Math.round(rows.at(-1).getBoundingClientRect().bottom),
          document.documentElement.scrollWidth - innerWidth,
        ];
      });
    const data = [await measure()];
    if (devices[k].width > 1000) {
      for (const ratio of [38.4, 40, 41.6]) {
        const style = await p.addStyleTag({
          content:
            ".discovery .lesson-list button[data-lesson]{grid-template-columns:" +
            ratio +
            "% auto 1fr auto!important}",
        });
        data.push(await measure());
        await style.evaluate((e) => e.remove());
      }
    }
    console.log(k, JSON.stringify(data));
    assert.equal(data[0][4], 0);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
