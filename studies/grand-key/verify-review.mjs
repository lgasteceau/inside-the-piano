import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, readFile, realpath } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  destination,
  devices,
  home,
  launch,
  pageFor,
  save,
} from "./browser.mjs";

const dir = await destination();
const run = await realpath(process.argv[3]);
const review = await realpath(process.argv[4]);
const repo = fileURLToPath(new URL("../../", import.meta.url));
for (const folder of [run, review])
  assert(relative(repo, folder).startsWith(".."));
const images = JSON.parse(await readFile(join(run, "paired/captures.json")));
const film = JSON.parse(await readFile(join(run, "film/film.json")));
const live = process.env.KEY_LIVE === "1";
const errors = [],
  checks = [],
  shots = [];
let server, browser;
try {
  if (!live) {
    assert(
      +process.env.KEY_PORT >= 1024 && +process.env.KEY_PORT !== 5624,
      "Choose a spare KEY_PORT",
    );
    server = spawn(
      process.execPath,
      [
        fileURLToPath(new URL("serve.mjs", import.meta.url)),
        process.env.KEY_PORT,
      ],
      {
        env: {
          ...process.env,
          KEY_DIST: join(run, "demo"),
          KEY_REVIEW: review,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const msg = await Promise.race([
      once(server.stdout, "data"),
      once(server.stderr, "data"),
    ]);
    assert.equal(String(msg[0]).trim(), home);
  }
  browser = await launch();
  const load = async (page) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    });
  };
  if (!live) {
    for (const name of ["planche", "details"]) {
      const page = await pageFor(
        browser,
        { width: 2048, height: 1024, dpr: 1 },
        errors,
      );
      await page.goto(`${home}review/${name}.html`);
      await load(page);
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      assert.equal(width, 2048);
      await page.screenshot({
        path: join(review, `${name}.png`),
        fullPage: true,
      });
      await page.close();
      checks.push(name);
    }
    const page = await pageFor(
      browser,
      { width: 1440, height: 1080, dpr: 1 },
      errors,
    );
    await page.goto(`${home}review/planche.html`);
    await page.evaluate(async (url) => {
      const v = document.createElement("video");
      v.src = url;
      v.muted = true;
      document.body.replaceChildren(v);
      document.body.style = "width:1440px;height:1080px;padding:0;margin:0";
      v.style =
        "width:1440px;height:1080px;display:block;border:none;border-radius:0";
      await new Promise((resolve, reject) => {
        v.onloadedmetadata = resolve;
        v.onerror = reject;
      });
    }, `${home}review/do4.webm`);
    const meta = await page.locator("video").evaluate((v) => ({
      duration: v.duration,
      width: v.videoWidth,
      height: v.videoHeight,
      range: v.seekable.length,
    }));
    assert.equal(meta.width, 1440);
    assert.equal(meta.height, 1080);
    assert.ok(
      Math.abs(meta.duration - film.duration / 1000) < 0.42,
      JSON.stringify(meta),
    );
    assert.ok(meta.range > 0);
    console.log(meta);
    checks.push({ movie: meta });
    for (const { shot, t } of film.events.filter((e) => e.type === "strike")) {
      await page.evaluate(
        async (at) => {
          const v = document.querySelector("video");
          await new Promise((resolve, reject) => {
            v.onseeked = resolve;
            v.onerror = reject;
            v.currentTime = at;
          });
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        },
        Math.max(0.05, t / 1000 - 0.04),
      );
      const path = join(dir, `shot-${shot}.png`);
      await page.screenshot({ path });
      if (shot === 2)
        await page.screenshot({ path: join(review, "poster.png") });
      shots.push({ shot, t });
    }
    const audio = await page.evaluate(
      async (events) => {
        const url = document.querySelector("video").src;
        const context = new OfflineAudioContext(2, 48000, 48000);
        const samples = await context.decodeAudioData(
          await (await fetch(url)).arrayBuffer(),
        );
        const pcm = samples.getChannelData(0),
          sr = samples.sampleRate;
        return {
          duration: samples.duration,
          rate: sr,
          channels: samples.numberOfChannels,
          attacks: events.map(({ shot, t }) => {
            const start = Math.floor((t / 1e3 - 0.22) * sr),
              end = Math.floor((t / 1e3 + 0.34) * sr);
            let peak = 0,
              first;
            for (let i = start; i <= end; i++) {
              peak = Math.max(peak, Math.abs(pcm[i]));
              if (!first && Math.abs(pcm[i]) > 0.003) first = i;
            }
            return { shot, peak, lag: (first * 1000) / sr - t };
          }),
        };
      },
      film.events.filter((e) => e.type === "strike"),
    );
    await save(dir, "film-audio.json", audio);
    assert.equal(audio.attacks.length, 8);
    assert.ok(
      audio.attacks.every((r) => Math.abs(r.lag) < 110 && r.peak > 0.01),
      JSON.stringify(audio.attacks),
    );
    checks.push({ decoded: audio });
    await page.close();
  }
  await access(join(review, "poster.png"));
  for (const layout of ["desktop", "tablet", "mobile", "wide", "small"]) {
    const page = await pageFor(browser, devices[layout], errors);
    page.on("response", (response) => {
      if (response.status() >= 400)
        errors.push([response.status(), response.url()]);
    });
    await page.goto(`${home}review/index.html`);
    await page.waitForFunction(
      () => window.review && document.getElementById("b").src,
    );
    await load(page);
    const area = page.locator("#canvas");
    const assertLayout = async () => {
      const dims = await page.evaluate(() => {
        const rect = (el) =>
          [el.x, el.y, el.width, el.height].map((n) => Math.round(n * 10) / 10);
        return {
          width: innerWidth,
          scroll: document.documentElement.scrollWidth,
          figures: [...document.querySelectorAll("figure img")].map((el) =>
            rect(el.getBoundingClientRect()),
          ),
          mode: document.getElementById("canvas").className,
          headers: document.querySelectorAll("table.bench tbody tr").length,
        };
      });
      assert.equal(dims.width, dims.scroll, `Overflow ${layout} ${dims.mode}`);
      assert.equal(dims.headers, 12);
      if (dims.mode === "split") assert.deepEqual(...dims.figures);
      return dims;
    };
    checks.push({ layout, dims: await assertLayout() });
    await page.screenshot({
      path: join(dir, `${layout}-board.png`),
      scale: "css",
    });
    if (layout === "desktop")
      await page.screenshot({
        path: join(dir, "full.png"),
        fullPage: true,
        scale: "css",
      });
    const range = page.getByRole("slider");
    await range.focus();
    await range.press("End");
    assert.equal(await range.inputValue(), "100");
    await range.press("Home");
    assert.equal(await range.inputValue(), "0");
    const b = await area.boundingBox();
    if (devices[layout].touch)
      await page.touchscreen.tap(b.x + b.width * 0.75, b.y + b.height * 0.36);
    else await page.mouse.click(b.x + b.width * 0.75, b.y + b.height * 0.36);
    assert.ok(Math.abs(Number(await range.inputValue()) - 75) < 3);
    await page.locator("#double").click();
    await assertLayout();
    await page.locator("#blink").click();
    await page.locator("#swap").click();
    assert.ok((await area.getAttribute("class")).includes("showing"));
    await page.locator("#split").click();
    await page.locator("#next").click();
    assert.equal(await page.locator("#pick").inputValue(), "dkfront");
    await page.locator("#prev").click();
    assert.equal(await page.locator("#pick").inputValue(), "dkchain");
    const ids =
      layout === "desktop"
        ? images.series.map((s) => s.id)
        : ["dkescape", "dkghost", "phototurn"];
    for (const id of ids) {
      await page.selectOption("#pick", id);
      await load(page);
      await assertLayout();
      const s = images.series.find((s) => s.id === id);
      assert.equal(
        await page.locator("#b").getAttribute("src"),
        s.images[1].path,
      );
      assert.equal(
        await page.locator("#show").getAttribute("href"),
        `/${s.images[1].query}`,
      );
      assert.equal(new URL(page.url()).searchParams.get("paire"), id);
    }
    await page.selectOption("#pick", "dkescape");
    await load(page);
    await area.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: join(dir, `${layout}-macro.png`),
      scale: "css",
    });
    if (["desktop", "mobile"].includes(layout)) {
      const video = page.locator("video");
      await page.locator("#chapters button").nth(4).click();
      await page.waitForFunction(() => {
        const v = document.querySelector("video");
        return (
          !v.seeking &&
          !v.paused &&
          v.currentTime > window.review.chapters[4].at + 0.1
        );
      });
      const status = await video.evaluate((v) => {
        v.pause();
        v.textTracks[0].mode = "hidden";
        return { t: v.currentTime, chapters: v.textTracks.length };
      });
      assert.equal(status.chapters, 1);
      await page.waitForFunction(
        () => document.querySelector("video").textTracks[0].cues?.length === 16,
      );
      assert.ok(Math.abs(film.chapters[4].at / 1000 - status.t) < 1);
      checks.push({ layout, seek: status.t });
    }
    console.log(layout, ids.length, "pairs inspected");
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "result.json", { checks, errors, shots });
  await browser?.close();
  if (server && server.exitCode === null) server.kill("SIGTERM");
}
