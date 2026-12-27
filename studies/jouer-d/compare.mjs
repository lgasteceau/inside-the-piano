import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/jouer-d/", import.meta.url);
const folder = process.argv.includes("--capture")
  ? new URL("preuves/", import.meta.url)
  : new URL("preuves/", out);
await mkdir(folder, { recursive: true });
const browser = await launch();
const results = [],
  errors = [];
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: 1,
      locale: "fr-FR",
    });
    page.setDefaultTimeout(75000);
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 360));
    });
    page.on("request", (r) => {
      if (!/^(file|data|blob):/.test(r.url())) errors.push(r.url());
    });
    for (const id of ["a", "b", "c", "d", "e"]) {
      const file = { a: "../jouer/svg", b: "../jouer/3d" }[id] ?? `${id}-3d`;
      const start = performance.now();
      if (id === "d" || id === "e") await page.click(`#${id}`);
      else await page.goto(new URL(`${file}.html?measure&delay=0`, out).href);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        );
      });
      const timeToView = Math.round(performance.now() - start);
      const read = () =>
        page.evaluate(() => {
          const { piano, read } = window.probe;
          return {
            ...read(),
            notes: [...piano.held.values()],
            pedals: piano.pedals.size,
            voices: piano.voices.length,
          };
        });
      const state = await read();
      assert.equal(state.view ?? state.mode, { a: "svg", b: "3d" }[id] ?? id);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      const shot = async (label) => {
        await page.waitForTimeout(200);
        await page.screenshot({
          path: fileURLToPath(new URL(`${width}-${id}-${label}.png`, folder)),
          fullPage: true,
        });
      };
      await page.click("#latch");
      const chord = async () => {
        for (const n of [60, 64, 67]) {
          const button = page.locator(`[data-midi="${n}"]`);
          const rect = await button.boundingBox();
          const point = { x: rect.width * 0.5, y: rect.height * 0.84 };
          if (mobile) await button.tap({ position: point });
          else await button.click({ position: point });
        }
      };
      await chord();
      assert.deepEqual((await read()).notes, [60, 64, 67]);
      await shot("tenue");
      await page.click("#pedal");
      await chord();
      assert.deepEqual((await read()).notes, []);
      assert.equal((await read()).pedals, 1);
      await shot("forte");
      await page.click("#stop");
      await page.click("#latch");
      assert.equal((await read()).voices, 0);
      const data = await page.evaluate(async () => {
        const { probe } = window,
          s = probe.samples;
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
          await sleep(220);
        }
        await run(16);
        for (const list of Object.values(s))
          if (Array.isArray(list)) list.length = 0;
        s.missed = 0;
        const strikes = probe.piano.strikes;
        await run(100);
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
        await sleep(180);
        return {
          ...probe.read(),
          metrics,
          impacts: s.impact.length,
          attacks: probe.piano.strikes - strikes,
          idle: s.draw.length - idle,
        };
      });
      console.log(
        width,
        id,
        timeToView,
        data.metrics,
        data.calls,
        data.triangles,
      );
      assert.equal(data.attacks, 100);
      assert.equal(data.impacts, 100);
      assert.equal(data.idle, 0);
      assert.deepEqual(errors, []);
      results.push({ width, id, timeToView, ...data });
      await writeFile(
        new URL("mesures.json", folder),
        JSON.stringify({ browser: browser.version(), results }, null, 2),
      );
    }
    await page.close();
  }
} finally {
  await browser.close();
}
