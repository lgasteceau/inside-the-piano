import assert from "node:assert/strict";
import sharp from "sharp";
import { meters } from "../grand-key/sound-probe.mjs";
import {
  camera,
  devices,
  orbitRun,
  renderer,
  identical,
  pageFor as open,
  settle,
  stats,
  navigate as visit,
} from "./browser.mjs";

export async function switchTo(page, look) {
  await page.evaluate(
    (id) => window.pianoVisit.rendering.setState(id, true),
    look,
  );
  await settle(page);
}
export async function pixels(page) {
  return sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer();
}
export function difference(before, after) {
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
// Compare temporal changes with a doubled render at the same poses. Only
// a sparse luminance grid survives each frame. No images or video are saved.
export async function motionAt(page, anchor, width, height, name, id) {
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

// The studio and the interior lab use the same keyboard, audio, orbit and
// responsive checks. The archived studio keeps its own port and order.
export async function exerciseLab(
  browser,
  errors,
  home,
  views,
  choices,
  initial,
  actions = false,
) {
  const still = { reducedMotion: "reduce" };
  const pageFor = (b, size, issues, extra) =>
    open(b, size, issues, extra, home);
  const navigate = (p, q, fallback = false) => visit(p, q, fallback, home);
  const size = { width: 1024, height: 768 };
  const last = initial === "interieur" ? initial : "B";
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
    p.locator(".rendering").getByRole("button", {
      name: `${id === "interieur" ? "C+" : id} ·`,
      exact: false,
    });
  async function check(p, touch = false) {
    const pose = await camera(p);
    for (const id of choices) {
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
  assert.equal(
    await control(page, initial).getAttribute("aria-pressed"),
    "true",
  );
  const homePose = await camera(page);
  const { x, y, width, height } = homePose.bounds;
  await page.mouse.move(x + width * 0.18, y + height * 0.56);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.29, y + height * 0.58, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -65);
  await settle(page);
  // The felt comparison also changes the mounted head. Upload each
  // geometry once before asserting that all subsequent orbits are stable.
  if (actions) await check(page);
  const rotated = await state();
  assert.notDeepEqual(homePose.orientation, (await camera(page)).orientation);
  assert.notEqual(homePose.zoom, (await camera(page)).zoom);
  await check(page);
  identical(rotated, await state(), "rotated, zoomed");
  // Exercise the same GL context all the way around the soundboard. No
  // image collection. All finishes must always share the very same pose and buffers.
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
    for (const id of choices) {
      await switchTo(page, id);
      identical(pose, await camera(page), `orbital station ${i}`);
      assert.deepEqual((await state()).memory, rotated.memory);
    }
  }
  identical(rotated, await state(), "one full turn");
  console.log(
    "30 cycles",
    choices.join("/"),
    "geometry and texture counts stable",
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
  if (actions) await check(page);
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
  console.log("Do4 held across finishes, one attack, release OK");
  for (const id of ["geste", "apres", "pedale"]) {
    await navigate(page, `mode=comprendre&parcours=${id}&rendu=C`);
    if (actions && (await state()).nav.reading !== "coupe") await check(page);
    else assert.equal(await page.locator(".rendering").count(), 0);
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
    [1471, 900],
    [1470, 900],
    [1341, 850],
    [1340, 850],
    [1321, 850],
    [1320, 850],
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
    await control(regular, last).click();
    const params = new URL(regular.url()).searchParams;
    assert.equal(params.get("rendu"), last === initial ? null : last, name);
    assert.deepEqual(
      params.get("cadre").split(",").map(Number),
      new URLSearchParams(q).get("cadre").split(",").map(Number),
    );
    for (const key of ["piece", "calques", "macro", "configuration"]) {
      const value = new URLSearchParams(q).get(key);
      if (value)
        assert.equal(
          params.get(key),
          key === "piece" && value === "keys" ? null : value,
          `${name} ${key}`,
        );
    }
    await regular.reload();
    await regular.waitForSelector("[data-ready=true]");
    assert.equal(
      await control(regular, last).getAttribute("aria-pressed"),
      "true",
    );
  }
  await regular.close();
  console.log("Keyboard, touch, navigation, focus, camera, masks and links OK");
}

// Count live handles after warming all programs in a single context.
export async function cyclePrograms(p, enter, first, choices) {
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const counts = {};
    for (const kind of [
      "Program",
      "Buffer",
      "VertexArray",
      "Texture",
      "Framebuffer",
      "Renderbuffer",
    ]) {
      const inventory = new WeakSet();
      counts[kind] = 0;
      const make = `create${kind}`,
        drop = `delete${kind}`;
      const create = gl[make],
        dispose = gl[drop];
      gl[make] = function (...args) {
        const id = create.apply(this, args);
        if (id) {
          inventory.add(id);
          counts[kind]++;
        }
        return id;
      };
      gl[drop] = function (id) {
        if (inventory.delete(id)) counts[kind]--;
        return dispose.call(this, id);
      };
    }
    window.liveGL = counts;
  });
  assert.ok(choices.includes(first));
  const order = [...choices.filter((choice) => choice !== first), first];
  await enter(first);
  const pose = await camera(p);
  const initial = await p.evaluate(() => window.liveGL);
  const result = await p.evaluate(async (order) => {
    const v = window.pianoVisit;
    const raf = () => new Promise(requestAnimationFrame);
    const events = [];
    for (let turn = 0; turn < 32; turn++) {
      for (const id of order) {
        const { frame } = v.api.read();
        const t = performance.now();
        v.rendering.setState(id, true);
        do {
          await raf();
          if (performance.now() - t > 10000) throw Error("switch timeout");
        } while (v.api.read().frame === frame);
        const ms = performance.now() - t;
        await raf();
        await raf();
        events.push({ turn, id, ms, inventory: { ...window.liveGL } });
      }
    }
    return events;
  }, order);
  for (const id of order) {
    const sequence = result.filter((r) => r.id === id);
    const stable = sequence.slice(2);
    for (const row of stable)
      assert.deepEqual(row.inventory, stable[0].inventory, `${id} ${row.turn}`);
    assert.equal(stable.length, 30);
    const times = stats(stable.map((r) => r.ms));
    console.log(
      id,
      "first/median/p95 ms",
      [sequence[0].ms, times.median, times.p95].map((x) => x.toFixed(1)),
      stable[0].inventory,
    );
  }
  await settle(p);
  identical(pose, await camera(p), "30 switches");
  assert.ok(initial.Program > 0);
  console.log("initial", first, initial);
}

// One warmed context. Counterbalance order and re-use exactly the same
// physical buffer, pose, 0.11 radian orbit and 24 warm frames for A, B and C.
export async function measureOrbits(browser, errors, home, cases, checkDetail) {
  const read = (page) => page.evaluate(() => window.pianoVisit.api.read());
  const looks = ["A", "B", "C"];
  const layout = process.env.PIANO_LAYOUT || "desktop";
  const p = await open(browser, devices[layout], errors, {}, home);
  const orders = (process.env.PIANO_ORDERS || "ABC,CBA,BCA,ACB,CAB,BAC").split(
    ",",
  );
  const repeats = Number(process.env.PIANO_REPEATS || 1);
  assert.ok(
    Number.isInteger(repeats) &&
      repeats > 0 &&
      orders.every((o) => o.split("").sort().join("") === "ABC"),
  );
  const frames = Number(process.env.PIANO_FRAMES || 90),
    warm = 24;
  for (const { id, query, sweep } of cases) {
    await visit(p, query, false, home);
    const pose = await camera(p),
      { frameData, wireDetail } = await read(p);
    for (const look of looks) {
      await switchTo(p, look);
      await orbitRun(p, 24, 0, frameData, sweep);
      await settle(p);
      identical(pose, await camera(p), id);
    }
    const { memory } = await read(p);
    console.log(
      id,
      layout,
      (await renderer(p)).renderer,
      pose.buffer,
      memory,
      "detail",
      wireDetail,
    );
    const results = { A: [], B: [], C: [] },
      blocks = { A: [], B: [], C: [] };
    for (const order of orders)
      for (const letter of order) {
        await switchTo(p, letter);
        identical(pose, await camera(p), `${id} after switch`);
        const block = [];
        for (let i = 0; i < repeats; i++) {
          const run = await orbitRun(p, frames, warm, frameData, sweep);
          assert.ok(run.ext, "GPU timer required");
          assert.deepEqual(run.memory, memory, `${id} allocations`);
          block.push(...run.samples.slice(1));
          await settle(p);
          identical(pose, await camera(p), `${id} after orbit`);
        }
        const g = stats(block.map((x) => x.gpu));
        blocks[letter].push(
          [g.median, g.p95].map((v) => v.toFixed(2)).join("/"),
        );
        results[letter].push(...block);
      }
    for (let i = 0; i < results.A.length; i++) {
      const a = results.A[i],
        b = results.B[i],
        c = results.C[i];
      assert.equal(a.draws, b.draws, id);
      assert.equal(a.triangles, b.triangles, id);
      checkDetail(a, c, id);
    }
    const n = (await read(p)).frame;
    await p.waitForTimeout(1000);
    assert.equal((await read(p)).frame, n, "no idle frames");
    for (const [letter, series] of Object.entries(results)) {
      const metric = (key) => stats(series.map((x) => x[key]));
      const i = metric("interval"),
        g = metric("gpu");
      console.log(
        "blocks",
        id,
        letter,
        "gpu50/95",
        blocks[letter].join(" "),
        "median fps",
        (1000 / i.median).toFixed(2),
      );
      console.log(
        "perf",
        id,
        letter,
        series.length,
        "fps i95 cpu50 gpu50 gpu95 >25 draws tris",
        [
          1000 / i.mean,
          i.p95,
          metric("cpu").median,
          g.median,
          g.p95,
          series.filter((x) => x.interval > 25).length,
          metric("draws").median,
          metric("triangles").median,
        ]
          .map((v) => +v.toFixed(2))
          .join(" "),
      );
    }
  }
  await p.close();
}
