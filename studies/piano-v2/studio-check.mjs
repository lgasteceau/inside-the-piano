// Headless, entirely in memory unless explicitly rebuilding the nine WebPs.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { meters } from "../grand-key/sound-probe.mjs";
import {
  camera,
  home,
  identical,
  launchBench,
  navigate,
  orbitRun,
  pageFor,
  renderer,
  settle,
  stats,
} from "./browser.mjs";

const witness = "http://127.0.0.1:5702/";
const exportBoard = process.argv.includes("--board");
const errors = [],
  browser = await launchBench(process.env.PIANO_BURST === "1");

const views = {
  ouvert: "cadre=-.156,.722,.21,.646,.263,.96",
  ferme: "configuration=ferme&cadre=.015,.503,.115,-.69,.154,.79",
  clavier: "piece=keys&macro=1&cadre=0,.811,.642,.613,.331,1.58",
};
const still = { reducedMotion: "reduce" };
const size = { width: 1024, height: 768 };
async function switchTo(page, look) {
  await page.evaluate(
    (id) => window.pianoVisit.rendering.setState(id, true),
    look,
  );
  await settle(page);
}
async function pixels(page) {
  return sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer();
}
function difference(before, after) {
  assert.equal(before.length, after.length);
  let pixels = 0,
    peak = 0;
  for (let i = 0; i < before.length; i += 3) {
    const d = Math.max(
      ...[0, 1, 2].map((j) => Math.abs(before[i + j] - after[i + j])),
    );
    if (d > 0) pixels++;
    peak = Math.max(peak, d);
  }
  return { pixels, peak };
}
async function parity() {
  const old = await pageFor(browser, size, errors, still, witness);
  const page = await pageFor(browser, size, errors, still);
  for (const [view, q] of Object.entries(views)) {
    const a = await Promise.all(
      [
        [old, witness],
        [page, home],
      ].map(async ([p, origin]) => {
        await navigate(p, `capture&${q}`, false, origin);
        await p.addStyleTag({
          content: ".heading { visibility: hidden !important }",
        });
        return camera(p);
      }),
    );
    identical(a[0], a[1], view);
    const reference = await pixels(old);
    const initial = await pixels(page);
    const images = {};
    for (const look of "ABC") {
      await switchTo(page, look);
      identical(a[0], await camera(page), view + look);
      images[look] = await pixels(page);
    }
    await switchTo(page, "A");
    const baseline = difference(reference, images.A);
    const restored = difference(images.A, await pixels(page));
    const lights = difference(images.A, images.B);
    const finishes = difference(images.B, images.C);
    console.log(view, { baseline, restored, lights, finishes });
    assert.ok(
      lights.pixels > 1000 && finishes.pixels > 1000,
      "two distinct variations",
    );
    assert.equal(baseline.peak, 0, "original A");
    assert.equal(restored.peak, 0, "A after C");
    assert.equal(difference(initial, images.C).peak, 0, "C on first paint");
    // A cached program can retain the previous finish even if the camera,
    // the UI and the current uniform value are correct. Start from B as
    // well as C and compare each transition to a fresh direct entry.
    for (const look of "BCA") {
      await navigate(page, `capture&rendu=${look}&${q}`);
      await page.addStyleTag({
        content: ".heading { visibility: hidden !important }",
      });
      const direct = difference(images[look], await pixels(page));
      assert.equal(direct.peak, 0, `${view} direct ${look} vs switch`);
      for (const next of "BAC") {
        await switchTo(page, next);
        const delta = difference(images[next], await pixels(page));
        assert.equal(delta.peak, 0, `${view} from ${look} to ${next}`);
      }
    }
    for (const [look, image] of Object.entries(images)) {
      const url = new URL(
        `../../docs/piano-v2/studio-v281/${view}-${look}.webp`,
        import.meta.url,
      );
      const webp = await sharp(image, { raw: { ...size, channels: 3 } })
        .resize(800, 600)
        .webp({ quality: 89, effort: 5 })
        .toBuffer();
      if (exportBoard) await writeFile(url, webp);
      else if (process.argv.includes("--verify-board"))
        assert.ok(
          webp.equals(await readFile(url)),
          `Board changed at ${view} ${look}`,
        );
    }
  }
  await old.close();
  await page.close();
}

async function measure() {
  const page = await pageFor(browser, { width: 1440, height: 900 }, errors);
  const frames = 90,
    warm = 24;
  const orders = ["ABC", "CBA", "BCA", "ACB", "CAB", "BAC"];
  if (process.argv.includes("--reverse")) orders.reverse();
  const read = () => page.evaluate(() => window.pianoVisit.api.read());
  for (const [view, q] of Object.entries(views)) {
    await navigate(page, `rendu=A&${q}`);
    const pose = await camera(page);
    const anchor = (await read()).frameData;
    console.log(view, await renderer(page), pose.buffer, anchor);
    const data = { A: [], B: [], C: [] };
    const toggle = await page.evaluate(async () => {
      const v = window.pianoVisit,
        results = [];
      for (const id of "BCABCA") {
        const f = v.api.read().frame;
        const t = performance.now();
        v.rendering.setState(id, true);
        while (v.api.read().frame === f)
          await new Promise(requestAnimationFrame);
        const { draws, triangles } = v.api.read();
        results.push([id, Math.round(performance.now() - t), draws, triangles]);
        for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
      }
      return results;
    });
    console.log(
      "switch (ms to first submission, calls, triangles)",
      JSON.stringify(toggle),
    );
    const memory = (await read()).memory;
    for (const order of orders)
      for (const id of order) {
        await switchTo(page, id);
        identical(pose, await camera(page), view + id);
        const run = await orbitRun(page, frames, warm, anchor);
        assert.ok(run.ext, "GPU timer required");
        assert.deepEqual(run.memory, memory);
        data[id].push(...run.samples.slice(1));
        await settle(page);
        identical(pose, await camera(page), `Orbit return ${id}`);
      }
    console.log("stable memory", memory);
    for (const [id, series] of Object.entries(data)) {
      await switchTo(page, id);
      const before = await read();
      await page.waitForTimeout(1000);
      assert.equal((await read()).frame, before.frame, "no idle frames");
      const metric = (key) => stats(series.map((x) => x[key]));
      const interval = metric("interval"),
        gpu = metric("gpu");
      console.log(
        id,
        series.length,
        "fps, i95, cpu50, gpu50, gpu95, >25, draws, tris",
        [
          1000 / interval.mean,
          interval.p95,
          metric("cpu").median,
          gpu.median,
          gpu.p95,
          series.filter((s) => s.interval > 25).length,
          metric("draws").median,
          metric("triangles").median,
        ]
          .map((v) => +v.toFixed(2))
          .join(" "),
      );
    }
  }
  await page.close();
}
// Compare temporal changes with a doubled render at the same poses. Only
// a sparse luminance grid survives each frame. No images or video are saved.
async function motion() {
  const width = 960,
    height = 720;
  const page = await pageFor(browser, { width, height }, errors, still);
  for (const [name, q] of Object.entries(views)) {
    await page.setViewportSize({ width, height });
    await navigate(page, `capture&${q}`);
    const anchor = await page.evaluate(
      () => window.pianoVisit.api.read().frameData,
    );
    for (const id of "ABC") {
      await switchTo(page, id);
      const points = [];
      for (const scale of [1, 2]) {
        await page.setViewportSize({
          width: width * scale,
          height: height * scale,
        });
        await settle(page);
        const run = await page.evaluate(
          async ({ scale, width, height, anchor }) => {
            const a = window.pianoVisit.api,
              gl = document.querySelector(".stage canvas").getContext("webgl2");
            const w = width * scale,
              h = height * scale;
            if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h)
              throw Error("buffer changed");
            if (scale === 1) window.sensor = [];
            const pixels = new Uint8Array(w * h * 4);
            const luma = (x, y) => {
              const i = 4 * (y * w + x);
              return (
                (54 * pixels[i] +
                  183 * pixels[i + 1] +
                  19 * pixels[i + 2] +
                  239 * (255 - pixels[i + 3])) /
                256
              );
            };
            const sample = async (delta) => {
              await new Promise((resolve) => {
                a.after = () => {
                  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                  delete a.after;
                  resolve();
                };
                a.orbit(delta, anchor);
              });
            };
            const previous = new Int16Array((width * height) / 4);
            let total = 0,
              square = 0,
              hot = 0,
              raw = 0;
            const poses = [];
            for (let j = 0; j < 17; j++) {
              await sample(((j - 8) * 0.235) / 60);
              const { position, orientation, projection } = a.read();
              poses.push({ position, orientation, projection });
              let ix = 0;
              if (scale === 1)
                window.sensor.push(new Uint8ClampedArray(previous.length));
              const native = window.sensor[j];
              for (let y = 0; y < height; y += 2)
                for (let x = 0; x < width; x += 2) {
                  if (scale === 1) native[ix] = Math.round(luma(x, y));
                  else {
                    const u = x * 2,
                      v = y * 2;
                    const ref =
                      (luma(u, v) +
                        luma(u + 1, v) +
                        luma(u, v + 1) +
                        luma(u + 1, v + 1)) *
                      0.25;
                    const err = native[ix] - Math.round(ref);
                    if (j) {
                      const flicker = err - previous[ix];
                      square += flicker * flicker;
                      raw += (native[ix] - window.sensor[j - 1][ix]) ** 2;
                      hot += Math.abs(flicker) > 20 ? 1 : 0;
                      total++;
                    }
                    previous[ix] = err;
                  }
                  ++ix;
                }
            }
            if (scale === 2) delete window.sensor;
            await sample(0);
            return {
              poses,
              total,
              noise: total ? Math.sqrt(square / raw) : 0,
              rms: total ? Math.sqrt(square / total) : 0,
              hot,
            };
          },
          { scale, width, height, anchor },
        );
        if (scale === 1) points.push(...run.poses);
        else {
          identical(points, run.poses, "sampling registration");
          console.log(
            name,
            id,
            run.total,
            "RMS",
            run.rms.toFixed(3),
            "relative",
            run.noise.toFixed(3),
            "hot / million",
            Math.round((run.hot * 1e6) / run.total),
          );
        }
      }
    }
  }
  await page.close();
}
async function controls() {
  const page = await pageFor(browser, { width: 1440, height: 900 }, errors);
  const state = () =>
    page.evaluate(() => {
      const v = window.pianoVisit;
      const {
        phase,
        frameData,
        groups,
        layout,
        surface,
        visibleParts,
        memory,
      } = v.api.read();
      return {
        nav: v.nav,
        phase,
        frameData,
        groups,
        layout,
        surface,
        visibleParts,
        memory,
      };
    });
  const control = (p, id) =>
    p
      .locator(".rendering")
      .getByRole("button", { name: `${id} ·`, exact: false });
  async function check(p, touch = false) {
    const pose = await camera(p);
    for (const id of "BCA") {
      const button = control(p, id);
      if (touch) await button.tap();
      else await button.press(id === "C" ? "Space" : "Enter");
      await settle(p);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(
        await p.locator(".rendering [aria-pressed=true]").count(),
        1,
      );
      if (!touch)
        assert.ok(await button.evaluate((b) => b === document.activeElement));
      identical(pose, await camera(p), `camera while selecting ${id}`);
    }
  }
  await navigate(page, "mode=observer");
  assert.equal(await control(page, "C").getAttribute("aria-pressed"), "true");
  const homePose = await camera(page);
  const { x, y, width, height } = homePose.bounds;
  await page.mouse.move(x + width * 0.18, y + height * 0.56);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.29, y + height * 0.58, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -65);
  await settle(page);
  const rotated = await state();
  assert.notDeepEqual(homePose.orientation, (await camera(page)).orientation);
  assert.notEqual(homePose.zoom, (await camera(page)).zoom);
  await check(page);
  identical(rotated, await state(), "rotated, zoomed");
  // Exercise the same GL context all the way around the soundboard. No
  // image collection. A/B/C must always share the very same pose and buffers.
  for (let i = 1; i <= 30; i++) {
    await page.evaluate(
      ({ angle, anchor }) => window.pianoVisit.api.orbit(angle, anchor),
      {
        angle: i === 30 ? 0 : (2 * Math.PI * i) / 30,
        anchor: rotated.frameData,
      },
    );
    await settle(page);
    const pose = await camera(page);
    for (const id of "BCA") {
      await switchTo(page, id);
      identical(pose, await camera(page), `orbital station ${i}`);
      assert.deepEqual((await state()).memory, rotated.memory);
    }
  }
  identical(rotated, await state(), "one full turn");
  console.log(
    "30 cycles BCA, geometry and texture counts stable",
    rotated.memory,
  );
  await page.getByRole("button", { name: "Agrandir la scène" }).click();
  await settle(page);
  await check(page);
  await page.locator(".shrink button").first().click();
  await settle(page);
  await page.getByRole("button", { name: "Fermé", exact: true }).click();
  await control(page, "C").click();
  await settle(page);
  assert.equal((await state()).nav.setting, "ferme");
  await check(page);
  await navigate(
    page,
    "mode=anatomie&configuration=demonte&calques=101000020&piece=keys&macro=1&reperes=1&phase=tenue",
  );
  const detail = await state();
  await check(page);
  identical(detail, await state(), "detail and masks");
  await page.addInitScript(meters);
  await navigate(page, "mode=comprendre&parcours=pedale&plan=piano");
  await page.locator(".do-key").click();
  await settle(page);
  await check(page);
  assert.deepEqual(
    await page.evaluate(() => ({
      sounding: window.pianoVisit.clock.sounding,
      attacks: window.mix.events.filter((e) => e.type === "source").length,
    })),
    { sounding: true, attacks: 1 },
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.evaluate(() => window.pianoVisit.clock.sounding),
    false,
  );
  console.log("Do4 held across BCA, one attack, release OK");
  for (const id of ["geste", "apres", "pedale"]) {
    await navigate(page, `mode=comprendre&parcours=${id}&rendu=C`);
    assert.equal(await page.locator(".rendering").count(), 0);
    await page.getByRole("button", { name: "Observer", exact: true }).click();
    await settle(page);
    assert.equal(await control(page, "C").getAttribute("aria-pressed"), "true");
  }
  await navigate(page, "mode=observer&diagramme", true);
  assert.equal(await page.locator(".rendering").count(), 0);
  await page.close();
  const touch = await pageFor(browser, { ...size, touch: true }, errors, still);
  await navigate(touch, "mode=observer");
  for (const [w, h] of [
    [1024, 768],
    [925, 768],
    [924, 768],
    [768, 1024],
    [431, 820],
    [430, 820],
    [390, 844],
    [320, 650],
  ]) {
    await touch.setViewportSize({ width: w, height: h });
    await settle(touch);
    const fits = await touch.evaluate(() => {
      const buttons = [...document.querySelectorAll(".mast button")].filter(
        (b) => b.clientWidth,
      );
      return (
        document.body.scrollWidth <= innerWidth &&
        buttons.every((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            b.contains(
              document.elementFromPoint(
                r.left + r.width / 2,
                r.top + r.height / 2,
              ),
            )
          );
        })
      );
    });
    assert.ok(fits, `header ${w}`);
    if ([1024, 390, 320].includes(w)) await check(touch, true);
  }
  // Text-only zoom in expanded view must not bring the masthead back
  // under the buttons. Freeze font sizes before scaling descendants.
  await navigate(touch, "mode=observer&grand=1&rendu=C");
  await touch.evaluate(() => {
    const elements = [...document.querySelectorAll("body *")].filter(
      (e) =>
        e instanceof HTMLElement &&
        [...e.childNodes].some(
          (child) =>
            child.nodeType === Node.TEXT_NODE && child.textContent.trim(),
        ),
    );
    const sizes = elements.map((e) =>
      Number.parseFloat(getComputedStyle(e).fontSize),
    );
    elements.forEach((e, i) => {
      e.style.fontSize = `${sizes[i] * 2}px`;
    });
  });
  await touch.waitForSelector('[data-large-text="true"]');
  await settle(touch);
  assert.equal(await touch.locator(".mast").isVisible(), false);
  assert.ok(
    await touch.evaluate(() => {
      const controls = document.querySelector(".shrink");
      const stage = document.querySelector(".stage");
      return (
        document.documentElement.scrollWidth === 320 &&
        controls.getBoundingClientRect().bottom <=
          stage.getBoundingClientRect().top &&
        [...controls.querySelectorAll("button")].every(
          (b) => b.scrollWidth <= b.clientWidth + 1,
        )
      );
    }),
  );
  await check(touch, true);
  await touch.close();
  const regular = await pageFor(
    browser,
    { width: 1366, height: 768 },
    errors,
    still,
  );
  for (const [name, q] of Object.entries(views)) {
    await regular.goto(`${home}?rendu=C&${q}`);
    await regular.waitForSelector("[data-ready=true]");
    await control(regular, "B").click();
    const params = new URL(regular.url()).searchParams;
    assert.equal(params.get("rendu"), "B", name);
    assert.deepEqual(
      params.get("cadre").split(",").map(Number),
      new URLSearchParams(q).get("cadre").split(",").map(Number),
    );
    await regular.reload();
    await regular.waitForSelector("[data-ready=true]");
    assert.equal(
      await control(regular, "B").getAttribute("aria-pressed"),
      "true",
    );
  }
  await regular.close();
  console.log("Keyboard, touch, navigation, focus, camera, masks and links OK");
}
try {
  if (process.argv.includes("--controls")) await controls();
  else if (process.argv.includes("--motion")) await motion();
  else if (process.argv.includes("--measure")) await measure();
  else await parity();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
