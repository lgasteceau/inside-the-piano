import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const out = resolve(process.argv[2]);
await mkdir(out);
const b = await chromium.launch({
  channel: "chrome",
  args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
});
const origin = "http://127.0.0.1:5693/";
const results = [],
  errors = [];
try {
  for (const [name, width, height] of [
    ["pc", 1440, 900],
    ["tablet", 1024, 768],
    ["mobile", 390, 844],
    ["compact", 320, 650],
    ["laptop", 1280, 720],
  ]) {
    if (process.env.FORMATS && !process.env.FORMATS.split(",").includes(name))
      continue;
    const touch = width <= 1024;
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
      locale: "fr-FR",
    });
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("request", (r) => {
      if (!r.url().startsWith(origin) || /mp3|\.wav|\.ogg/.test(r.url()))
        errors.push(r.url());
    });
    p.on("response", (r) => {
      if (!r.ok()) errors.push(r.url());
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = async (selector, i = 0) => {
      const el = p.locator(selector).nth(i);
      if (touch) await el.tap();
      else await el.press("Enter");
    };
    const metrics = () =>
      p.locator("canvas").evaluate((el) => JSON.parse(el.dataset.metrics));
    const shot = async (label) => {
      await p.evaluate(() => {
        scrollTo(0, 0);
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur();
      });
      await p.waitForTimeout(100);
      const sizes = await p.evaluate(() => ({
        w: document.documentElement.scrollWidth,
        bottom: document
          .querySelector(".plate,.ideal,.map")
          .getBoundingClientRect().bottom,
        buttons: [...document.querySelectorAll(".registers button")]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.textContent),
      }));
      if (!["experience", "piano"].includes(label))
        assert.ok(
          sizes.bottom <= height,
          name + " " + label + " " + sizes.bottom,
        );
      if (label === "vibration") {
        const ratio = await p.locator(".ratio").boundingBox();
        assert.ok(ratio.y + ratio.height <= height);
        console.log(name, "ratio", ratio.y + ratio.height);
      }
      assert.equal(sizes.w, width, label + " " + name);
      assert.deepEqual(sizes.buttons, [], label + " " + name);
      await p.screenshot({ path: resolve(out, name + "-" + label + ".png") });
      return sizes.bottom;
    };
    await p.goto(origin + "?inspect&mode=comprendre&parcours=registres");
    await p.waitForSelector("canvas[data-metrics]");
    await p.evaluate(() => document.fonts.ready);
    const loading = await p.evaluate(() => ({
      ready: performance.now(),
      bytes: performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + r.encodedBodySize, 0),
    }));
    assert.equal(await p.locator("canvas").count(), 1);
    await p.keyboard.press("k");
    assert.equal(await p.evaluate(() => window.pianoVisit.clock.live), false);
    const bottom = await shot("longueurs"),
      rest = await metrics();
    await p.waitForTimeout(500);
    assert.deepEqual(rest, await metrics());
    await click(".insight button");
    await click(".keyboard button", 2);
    assert.equal(await p.locator("th").count(), 3);
    await click(".insight button", 1);
    assert.equal(await p.locator("th").nth(1).textContent(), "La5");
    await click(".insight button");
    await click(".row", 1);
    assert.match(await p.locator(".registers h2").textContent(), /Do3/);
    await click(".row", 0);
    await click(".bench-tools .accent");
    const perf = await p.evaluate(async () => {
      const el = document.querySelector("canvas");
      const intervals = [];
      let prev = await new Promise(requestAnimationFrame);
      for (let i = 0; i < 96; i++) {
        const now = await new Promise(requestAnimationFrame);
        if (i >= 12) intervals.push(now - prev);
        prev = now;
      }
      intervals.sort((a, b) => a - b);
      return {
        median: intervals[42],
        p95: intervals[79],
        fps: 84000 / intervals.reduce((x, y) => x + y),
        time: JSON.parse(el.dataset.metrics).time,
      };
    });
    assert.ok(perf.time > 1 && perf.time < 8);
    await click(".bench-tools .accent");
    await p.waitForTimeout(120);
    const paused = await metrics();
    await p.waitForTimeout(200);
    assert.deepEqual(paused, await metrics());
    await click(".bench-tools .accent");
    await p.waitForTimeout(160);
    assert.ok((await metrics()).time > paused.time);
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await p.waitForTimeout(90);
    const blurred = await metrics();
    await p.waitForTimeout(150);
    assert.deepEqual(blurred, await metrics());
    await click(".bench-tools button", 1);
    await p.locator(".time input").press("ArrowRight");
    await p.waitForTimeout(100);
    assert.equal((await metrics()).time, 0.01);
    await click(".mode", 1);
    await shot("macro");
    const macro = await metrics();
    await p.waitForTimeout(450);
    assert.deepEqual(macro, await metrics());
    await click(".bench-tools button", 1);
    await shot("loupe");
    for (const i of [1, 2, 0]) {
      await click(".keyboard button", i);
      assert.match(
        await p.locator(".row:visible").textContent(),
        ["La0", "Do3", "La5"].map((s) => new RegExp(s))[i],
      );
    }
    await click(".bench-tools button", 1);
    await p.locator(".registers input").press("ArrowRight");
    assert.equal(await p.locator(".registers input").inputValue(), "15");
    await click(".bench-tools button");
    await shot("bout");
    await click(".mode", 2);
    for (const [i, f] of ["880,0", "622,3", "440,0"].entries()) {
      await click(".choices button", i);
      assert.ok(
        (await p.locator(".registers output").textContent()).includes(f),
      );
    }
    await shot("experience");
    const wire = () => p.locator(".model path").last().getAttribute("d");
    const initial = await wire();
    await click(".model button");
    await p.waitForTimeout(90);
    await click(".model button");
    assert.notEqual(await wire(), initial);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click(".choices button", 0);
    await p.waitForTimeout(80);
    await click(".model button");
    await p.waitForTimeout(80);
    const step = await wire();
    assert.notEqual(step, initial);
    await p.waitForTimeout(100);
    assert.equal(await wire(), step);
    await click(".mode", 3);
    await p.waitForFunction(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes("photod-top")),
    );
    await click(".map .choices button", 1);
    assert.match(await p.locator(".map").textContent(), /acier nu/);
    await shot("piano");
    await click(".map .accent");
    assert.match(await p.locator(".registers h2").textContent(), /Do3/);
    await click(".keyboard button");
    await click(".mode");
    await p.waitForSelector("canvas[data-metrics]");
    await click(".bench-tools .accent");
    await shot("vibration");
    assert.match(await p.locator(".ratio").textContent(), /32 cycles/);
    const frozen = await metrics();
    assert.equal(frozen.time, 0.65);
    assert.deepEqual(await p.locator(".cycles").allTextContents(), [
      "0,08 cycle",
      "0,39 cycle",
      "2,60 cycles",
    ]);
    await p.waitForTimeout(300);
    assert.deepEqual(frozen, await metrics());
    await click(".bench-tools .accent");
    await p.waitForTimeout(100);
    assert.equal((await metrics()).time, 0);
    if (name === "pc") {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await p.waitForTimeout(150);
      await click(".bench-tools .accent");
      await p.waitForFunction(
        () =>
          JSON.parse(document.querySelector("canvas").dataset.metrics).time > 7,
      );
      await p.waitForFunction(
        () =>
          JSON.parse(document.querySelector("canvas").dataset.metrics).time ===
          0,
      );
      await p.evaluate(() => {
        const gl = document.querySelector("canvas").getContext("webgl2");
        const ext = gl.getExtension("WEBGL_lose_context");
        ext.loseContext();
        setTimeout(() => ext.restoreContext(), 500);
      });
      await p.waitForSelector(".flat");
      await p.waitForSelector("canvas:visible");
    }
    results.push({ name, width, height, bottom, rest, macro, perf, loading });
    console.log(name, bottom, perf);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(
    resolve(out, "report.json"),
    JSON.stringify({ results, errors, version: b.version() }, null, 2),
  );
  await b.close();
}
