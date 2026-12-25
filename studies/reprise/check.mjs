import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { launch } from "../piano-v2/browser.mjs";
const dir = process.env.REPRISE_SHOTS;
if (dir) await mkdir(dir, { recursive: true });
const url = "http://127.0.0.1:5694/";
const browser = await launch();
try {
  for (const [id, width, height] of [
    ["pc", 1440, 900],
    ["tablet", 1024, 768],
    ["mobile", 390, 844],
    ["compact", 320, 650],
  ]) {
    const touch = id !== "pc";
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.status() >= 400 || r.url().includes("audio")) errors.push(r.url());
    });
    p.setDefaultTimeout(7500);
    const click = (s) => (touch ? p.tap(s) : p.click(s));
    const text = (s) => p.locator(s).textContent();
    const wait = (t) =>
      p.waitForFunction(
        (title) => document.querySelector("#go")?.textContent === title,
        t,
      );
    const shot = async (n) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(140);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        n,
      );
      if (dir)
        await p.screenshot({
          path: `${dir}/${id}${n}.png`,
          fullPage: true,
        });
    };
    await p.goto(url);
    await wait("Frapper et tenir");
    await shot("repos");
    const geometry = await p.evaluate(() => [
      document.body.scrollHeight,
      document.querySelector("#go").getBoundingClientRect().bottom,
    ]);
    await click("#go");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await wait("Continuer");
    await click("#go");
    await wait("Réappuyer");
    assert.equal(await text("#score"), "1 frappe");
    await shot("tenue");
    for (const [amount, total] of [
      [10, 1],
      [45, 2],
      [100, 2],
    ]) {
      await click(`[data-rise="${amount}"]`);
      await shot(`retour${amount}`);
      if (amount === 45) {
        await click("#zoom");
        await shot("loupe");
        await click("#profile");
      }
      await click("#go");
      await wait("Revoir l’essai");
      assert.equal(
        await text("#score"),
        total === 2 ? "2 frappes" : "1 frappe",
      );
      await shot(`resultat${amount}`);
    }
    const measure = await p.evaluate(async () => {
      const intervals = [];
      const go = document.querySelector("#go");
      const scores = new Set();
      let last = 0;
      for (let i = 0; i < 2; i++) {
        go.click();
        last = 0;
        while (go.textContent === "Pause") {
          const t = await new Promise((r) => requestAnimationFrame(r));
          scores.add(document.querySelector("#score").textContent);
          if (last) intervals.push(t - last);
          last = t;
        }
      }
      intervals.sort((a, b) => a - b);
      const q = (r) =>
        Number(intervals[Math.floor(intervals.length * r)].toFixed(2));
      return {
        median: q(0.5),
        p95: q(0.95),
        fps: Math.round(
          (intervals.length * 1000) / intervals.reduce((x, y) => x + y),
        ),
        n: intervals.length,
        scores: [...scores],
      };
    });
    assert.deepEqual(measure.scores, ["2 frappes"]);
    await click("#angle");
    await click("#tags");
    await click("#reset");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.reload();
    assert.equal(await p.getAttribute("#step", "aria-pressed"), "true");
    const step = () => p.press("#go", "Enter");
    for (let k = 0; k < 4; k++) await step();
    await wait("Réappuyer");
    await p.press("#rise", "End");
    await p.press("#rise", "ArrowLeft");
    assert.equal(await p.inputValue("#rise"), "99");
    await p.press("#rise", "Home");
    await step();
    await wait("Revoir l’essai");
    assert.equal(await text("#score"), "1 frappe");
    await p.press('[data-rise="45"]', "Space");
    for (let k = 0; k < 4; k++) await step();
    assert.equal(await text("#score"), "2 frappes");
    await click("header a");
    await p.waitForSelector(".cases article");
    await shot("planche");
    assert.deepEqual(await p.locator("article b").allTextContents(), [
      "1 frappe",
      "2 frappes",
      "2 frappes",
    ]);
    await p.locator("article a").nth(1).click();
    await wait("Réappuyer");
    assert.equal(await p.inputValue("#rise"), "45");
    assert.deepEqual(errors, []);
    console.log(id, JSON.stringify({ geometry, measure }));
    await p.close();
  }
} finally {
  await browser.close();
}
