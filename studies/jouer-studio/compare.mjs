import { launch } from "../grand/browser.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const out = new URL("../../build/jouer-studio/", import.meta.url);
const dir = process.argv.includes("--capture")
  ? new URL("preuves/", import.meta.url)
  : new URL("preuves/", out);
await mkdir(dir, { recursive: true });
const browser = await launch();
const errors = [],
  results = [];
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
      locale: "fr-FR",
    });
    page.setDefaultTimeout(75000);
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 300));
    });
    page.on("request", (r) => {
      if (!/^(file|data|blob):/.test(r.url())) errors.push(r.url());
    });
    for (const version of mobile
      ? ["studio", "temoin"]
      : ["temoin", "studio"]) {
      await page.goto(
        new URL(
          `${version === "studio" ? "jouer.html" : "../jouer-d/c-3d.html"}?measure`,
          out,
        ).href,
      );
      await page.evaluate(() => document.fonts.ready);
      for (const id of ["c", "d", "e"]) {
        if (id !== "c") await page.click(`#${id}`);
        await page.waitForTimeout(300);
        const state = await page.evaluate(() => {
          const { probe } = window;
          document.getElementById("latch").checked = true;
          for (const n of [60, 64, 67]) probe.play(`note${n}`, n);
          return {
            view: probe.read().view,
            held: [...probe.piano.held.values()],
          };
        });
        assert.equal(state.view, id);
        assert.deepEqual(state.held, [60, 64, 67]);
        await page.waitForTimeout(250);
        if (version === "studio") {
          await page.mouse.move(1, 1);
          await page.screenshot({
            path: fileURLToPath(new URL(`${width}-${id}.jpg`, dir)),
            quality: 86,
            fullPage: true,
          });
        }
        await page.click("#stop");
        await page.click("#latch");
        const sample = await page.evaluate(async () => {
          const { probe } = window;
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          const button = document.querySelector('[data-midi="60"]');
          button.focus({ preventScroll: true });
          async function run(n) {
            const start = performance.now();
            for (let i = 0; i < n; i++) {
              await sleep(Math.max(0, start + i * 120 - performance.now()));
              const code = `Key${"ADGJ"[i % 4]}`;
              const emit = (type) =>
                button.dispatchEvent(
                  new KeyboardEvent(type, {
                    bubbles: true,
                    code,
                    key: code.slice(-1).toLowerCase(),
                  }),
                );
              emit("keydown");
              await sleep(68);
              emit("keyup");
            }
            await sleep(200);
          }
          await run(12);
          const s = probe.samples;
          for (const list of Object.values(s))
            if (Array.isArray(list)) list.length = 0;
          s.missed = 0;
          const strikes = probe.piano.strikes;
          await run(64);
          const metrics = Object.fromEntries(
            Object.entries(s).map(([k, a]) => [
              k,
              Array.isArray(a)
                ? +[...a]
                    .sort((a, b) => a - b)
                    [Math.ceil(a.length * 0.95) - 1].toFixed(2)
                : a,
            ]),
          );
          const idle = s.draw.length;
          await sleep(200);
          return {
            ...probe.read(),
            metrics,
            impacts: s.impact.length,
            attacks: probe.piano.strikes - strikes,
            idle: s.draw.length - idle,
            stage: document.getElementById("stage").clientHeight,
          };
        });
        console.log(width, version, id, sample.stage, sample.metrics);
        assert.equal(sample.attacks, 64);
        assert.equal(sample.impacts, 64);
        assert.equal(sample.idle, 0);
        assert.deepEqual(errors, []);
        results.push({ width, version, id, ...sample });
        await writeFile(
          new URL("mesures.json", dir),
          JSON.stringify({ browser: browser.version(), results }, null, 2),
        );
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
