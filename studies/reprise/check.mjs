import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { launch } from "../piano-v2/browser.mjs";
const dir = process.env.REPRISE_SHOTS;
if (dir) await mkdir(dir, { recursive: true });
const url = "http://127.0.0.1:5695/";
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
    const cdp = await p.context().newCDPSession(p);
    async function drag(x, y, dx, dy, cancel = false) {
      if (!touch) {
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + dx, y + dy, { steps: 6 });
        await p.mouse.up();
      } else {
        for (let i = 0; i <= 6; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: i === 0 ? "touchStart" : "touchMove",
            touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }],
          });
        }
        await cdp.send("Input.dispatchTouchEvent", {
          type: cancel ? "touchCancel" : "touchEnd",
          touchPoints: [],
        });
      }
    }
    await click("#key");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await wait("Continuer");
    await click("#go");
    await wait("Réappuyer");
    assert.equal(await text("#score"), "1 frappe");
    await shot("tenue");
    const box = await p.locator("#key").boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await drag(x, y, 20, -90, touch);
    assert.ok(+(await p.inputValue("#rise")) >= 50);
    assert.equal(await text("#score"), "1 frappe");
    assert.equal(await p.getAttribute("#profile", "aria-pressed"), "true");
    const v = await p.inputValue("#rise");
    const stage = await p.locator("canvas").boundingBox();
    await drag(width / 2, stage.y + stage.height * 0.4, 66, 2);
    assert.equal(await p.getAttribute("#angle", "aria-pressed"), "true");
    assert.equal(await p.inputValue("#rise"), v);
    await click("#profile");
    for (const name of ["Rouleau", "Bâton", "Levier", "Attrape"]) {
      const b = p.locator("#parts button", { hasText: name });
      if (touch) await b.tap();
      else await b.press("Enter");
      assert.equal(await text("#title"), name);
      if (name === "Bâton") await shot("definition");
      await p.keyboard.press("Escape");
    }
    await drag(x, y, 0, 45);
    assert.ok(+(await p.inputValue("#rise")) < 40);
    assert.equal(await text("#score"), "1 frappe");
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
        await click("#compare");
        const axis = await p.getAttribute(".axis", "d");
        await shot("superposition");
        await click('[data-rise="10"]');
        assert.equal(await text("#legend"), "Bleu · après");
        await shot("inverse");
        await click('[data-rise="45"]');
        assert.equal(await p.getAttribute(".axis", "d"), axis);
        await click("#compare");
        await click("#profile");
      }
      await click(amount === 100 ? "#go" : "#key");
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
    if (width < 850) {
      for (const i of [2, 1]) {
        await p.locator(".switch button").nth(i).tap();
        assert.equal(await p.locator("article:visible").count(), 1);
        await shot(`planche${i}`);
      }
    }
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
