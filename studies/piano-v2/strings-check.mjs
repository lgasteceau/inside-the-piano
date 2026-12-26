// All checks stay in memory except --board, which writes the twelve
// final paired WebPs once the reference and reversibility have passed.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { views, notes, app } from "../../docs/piano-v2/cordage-v283/views.mjs";
import {
  camera,
  devices,
  identical,
  launchBench,
  navigate,
  orbitRun,
  pageFor as open,
  renderer,
  settle,
  stats,
} from "./browser.mjs";
import {
  cyclePrograms,
  difference,
  exerciseLab,
  motionAt,
  pixels,
  switchTo,
} from "./surface-check.mjs";

const home = `http://127.0.0.1:${Number(process.env.PIANO_PORT || new URL(app).port)}/`;
const pageFor = (b, size, errors, extra, origin = home) =>
  open(b, size, errors, extra, origin);
const witness = "http://127.0.0.1:5706/";
const errors = [],
  burst = process.env.PIANO_BURST === "1";
const browser = await launchBench(burst);
const still = { reducedMotion: "reduce" };
const selection = (process.env.PIANO_VIEWS || "").split(",").filter(Boolean);
const keep = (v) => !selection.length || selection.includes(v.id);
const read = (p) => p.evaluate(() => window.pianoVisit.api.read());
const go = (p, query, origin = home) => navigate(p, query, false, origin);

const looks = ["A", "B", "C"];
const cabinet = [
  { id: "ouvert", query: "cadre=-.156,.722,.21,.646,.263,.96" },
  {
    id: "ferme",
    query: "configuration=ferme&cadre=.015,.503,.115,-.69,.154,.79",
  },
  {
    id: "clavier",
    query: "piece=keys&macro=1&cadre=0,.811,.642,.613,.331,1.58",
  },
];
const cases = [
  ...cabinet,
  ...views,
  ...notes.slice(1).map(({ name: id, query }) => ({ id, query })),
];

async function motion() {
  const width = 960,
    height = 720;
  const page = await pageFor(browser, { width, height }, errors, still);
  for (const { id, query } of views.filter(keep)) {
    await page.setViewportSize({ width, height });
    await go(page, `capture&${query}`);
    const anchor = (await read(page)).frameData;
    for (const look of looks) {
      await switchTo(page, look);
      await motionAt(page, anchor, width, height, id, look);
    }
  }
  await page.close();
}
async function capture(page, query, origin = home) {
  await go(page, `capture&${query}`, origin);
  await page.addStyleTag({
    content: ".heading { visibility: hidden!important }",
  });
}
async function parity() {
  const write = process.argv.includes("--board"),
    verify = process.argv.includes("--verify-board");
  const proofs = [];
  const size = { width: 1024, height: 768 };
  const p = await pageFor(browser, size, errors, still),
    old = await pageFor(browser, size, errors, still, witness);
  for (const view of cases.filter(keep)) {
    const { id, query, crop } = view;
    await capture(old, query, witness);
    await capture(p, query);
    const pose = await camera(old);
    identical(pose, await camera(p), id);
    const renders = { A: await pixels(old), C: await pixels(p) };
    const detail = (await read(p)).wireDetail;
    assert.equal(detail.limited, 0);
    for (const look of ["A", "B", "C", "B", "A", "C"]) {
      await switchTo(p, look);
      identical(pose, await camera(p), id + look);
      const state = await read(p);
      if (look !== "C")
        assert.equal(state.wireDetail.blocks + state.wireDetail.pins, 0);
      else assert.deepEqual(state.wireDetail, detail);
      const frame = await pixels(p);
      if (!renders[look]) renders[look] = frame;
      else
        assert.equal(
          difference(renders[look], frame).peak,
          0,
          `${id} drift ${look}`,
        );
    }
    const ab = difference(renders.A, renders.B),
      bc = difference(renders.B, renders.C);
    console.log(
      "paired",
      id,
      ab,
      bc,
      detail.blocks,
      detail.pins,
      detail.max.toFixed(3),
    );
    if (id === "ferme" || id === "clavier") assert.equal(ab.peak, 0);
    if (!detail.blocks && !detail.pins)
      assert.equal(bc.peak, 0, `${id} dormant`);
    if (!view.photo) continue;
    assert.ok(ab.pixels > 1000, id);
    if (id !== "nappes") assert.ok(bc.pixels > 1000, id);
    if (!write && !verify) continue;
    for (const label of looks) {
      const url = new URL(
        `../../docs/piano-v2/cordage-v283/${id}-${label}.webp`,
        import.meta.url,
      );
      const image = sharp(renders[label], { raw: { ...size, channels: 3 } });
      if (crop) image.extract(crop);
      const webp = await image
        .resize(656)
        .webp({ quality: 89, effort: 5 })
        .toBuffer();
      proofs.push({ url, webp });
    }
  }
  await p.close();
  await old.close();
  assert.deepEqual(errors, []);
  for (const { url, webp } of proofs) {
    if (write) await writeFile(url, webp, { flag: "wx" });
    assert.ok(webp.equals(await readFile(url)), url.href);
  }
  if (proofs.length)
    console.log(
      proofs.length,
      "matched WebPs",
      proofs.reduce((sum, p) => sum + p.webp.length, 0),
      "bytes",
    );
}

async function resources() {
  for (const { id, query } of views.filter(
    (v) => keep(v) && ["filage", "tours"].includes(v.id),
  )) {
    console.log("switch", id);
    const p = await pageFor(browser, devices.desktop, errors, still);
    await cyclePrograms(
      p,
      (look) => go(p, `${query}&rendu=${look}`),
      process.env.PIANO_FIRST || "A",
      looks,
    );
    await p.close();
  }
}

async function controls() {
  await exerciseLab(
    browser,
    errors,
    home,
    Object.fromEntries(cases.map((v) => [v.id, v.query])),
    looks,
    "C",
  );
}

// One warmed context. Counterbalance order and re-use exactly the same
// physical buffer, pose, 0.11 radian orbit and 24 warm frames for A, B and C.
async function measure() {
  const layout = process.env.PIANO_LAYOUT || "desktop";
  const p = await pageFor(browser, devices[layout], errors);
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
  for (const { id, query } of cases.filter(keep)) {
    await go(p, query);
    const pose = await camera(p),
      { frameData, wireDetail } = await read(p);
    for (const look of looks) {
      await switchTo(p, look);
      await orbitRun(p, 24, 0, frameData);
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
          const run = await orbitRun(p, frames, warm, frameData);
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
      assert.ok(c.draws >= a.draws && c.draws <= a.draws + 2, id);
      assert.ok(c.triangles >= a.triangles, id);
      if (!["filage", "appui", "tours", "nappes"].includes(id))
        assert.equal(c.draws, a.draws, id);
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

// Compare live layer changes with the corresponding direct pose. This catches
// a stale ambient mask even if the UI, camera and layer flags are all correct.
async function masks() {
  const size = { width: 896, height: 672 };
  const page = await pageFor(browser, size, errors, still);
  const direct = await pageFor(browser, size, errors, still);
  const entry = async (p, q) => {
    await go(p, `capture&${q}`);
    await p.addStyleTag({
      content: ".heading { visibility: hidden!important }",
    });
  };
  const presets = [
    ...[1, 2, 3].map((i) => [
      views[i],
      [
        "000000000",
        "002000000",
        "001000000",
        "000000001",
        "000000002",
        "000000000",
      ],
    ]),
  ];
  for (const [v, settings] of presets) {
    await entry(page, v.query);
    const pose = await camera(page);
    const initial = await pixels(page);
    for (const mask of settings.slice(1)) {
      const q = new URLSearchParams(v.query);
      q.set("calques", mask);
      await page.evaluate(
        (m) => window.pianoVisit.patch({ masks: [...m].map(Number) }),
        mask,
      );
      await settle(page);
      identical(pose, await camera(page), `${v.id} mask`);
      const changed = await pixels(page);
      const { wireDetail } = await read(page);
      if (mask[2] === "2") assert.equal(wireDetail.blocks, 0);
      if (mask[8] === "2") assert.equal(wireDetail.pins, 0);
      if (mask === settings[0]) {
        assert.equal(difference(changed, initial).peak, 0, `${v.id} restore`);
        continue;
      }
      assert.ok(difference(changed, initial).pixels > 1000);
      await entry(direct, q.toString());
      identical(pose, await camera(direct), `${v.id} direct`);
      const immediate = difference(changed, await pixels(direct));
      assert.equal(immediate.peak, 0, `${v.id} direct ${mask}`);
      for (const id of looks) await switchTo(page, id);
      const restored = difference(changed, await pixels(page));
      assert.equal(restored.peak, 0, `${v.id} after C ${mask}`);
    }
    console.log(
      "Matched live, direct, A/B/C and restored masks",
      v.id,
      settings.join(" / "),
    );
  }
  await page.close();
  await direct.close();
}
// Sample one narrow scanline, never an animation or a screenshot sequence.
// The same physical pixels and mesh weights must recur on the return trip.
async function zoom() {
  const page = await pageFor(
    browser,
    { width: 960, height: 720 },
    errors,
    still,
  );
  for (const { id, query } of views.filter(keep)) {
    await capture(page, query);
    const pose = await camera(page);
    const start = await pixels(page);
    const result = await page.evaluate(async (id) => {
      const a = window.pianoVisit.api,
        anchor = a.read().frameData;
      const gl = document.querySelector(".stage canvas").getContext("webgl2");
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      const powers = [],
        signals = [];
      let blocks = 0,
        pins = 0,
        limited = 0,
        pixel = 0,
        weight = 0;
      const sample = (az, frame, measure = false) =>
        new Promise((resolve) => {
          a.after = () => {
            delete a.after;
            const s = a.read().wireDetail;
            blocks = Math.max(blocks, s.blocks);
            pins = Math.max(pins, s.pins);
            limited += s.limited;
            const scan = new Uint8Array(measure ? h * 4 : 0);
            if (measure)
              gl.readPixels(
                Math.floor(w * 0.63),
                0,
                1,
                h,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                scan,
              );
            resolve({ strength: id === "tours" ? s.coil : s.max, scan });
          };
          a.orbit(az, frame);
        });
      const top = id === "tours" ? 5 : 28,
        steps = 96;
      for (let j = 0; j <= 2 * steps; j++) {
        const i = Math.min(j, 2 * steps - j);
        const zoom = 1 + (top - 1) * (i / steps);
        const { strength, scan } = await sample(0, { ...anchor, zoom }, true);
        if (j <= steps) {
          powers.push(strength);
          signals.push(scan);
        } else {
          weight = Math.max(weight, Math.abs(powers[i] - strength));
          for (let k = 0; k < scan.length; k++)
            pixel = Math.max(pixel, Math.abs(scan[k] - signals[i][k]));
        }
      }
      // Sweep a complete rotation and pass through the foil of the strings.
      for (let i = 0; i < 72; i++) await sample((i * Math.PI) / 36, anchor);
      await sample(0, anchor);
      return { powers, pixel, weight, blocks, pins, limited };
    }, id);
    await settle(page);
    const { powers, pixel, weight, blocks, pins, limited } = result;
    const steps = powers.slice(1).map((v, i) => v - powers[i]);
    console.log(
      "zoom",
      id,
      "initial, final, largest step",
      powers[0],
      powers.at(-1),
      Math.max(...steps).toFixed(4),
      "peak blocks/pins",
      blocks,
      pins,
      "overflow",
      limited,
      "return RGB/weight",
      pixel,
      weight,
    );
    identical(pose, await camera(page), `${id} after zoom and orbit`);
    assert.equal(difference(start, await pixels(page)).peak, 0, id);
    assert.equal(weight, 0);
    assert.equal(pixel, 0);
    assert.equal(limited, 0);
    if (id === "filage" || id === "tours") {
      assert.equal(powers[0], 0);
      assert.equal(powers.at(-1), 1);
      assert.ok(Math.max(...steps) < 0.08 && Math.min(...steps) > -1e-6);
    }
  }
  await page.close();
}

async function shortcuts() {
  const marks = [
    ...notes,
    ...[0, 2, 3].map((i, j) => ({
      name: ["Nappes", "Appui", "Voir l’enroulement"][j],
      query: views[i].query,
    })),
  ];
  for (const [width, height, touch] of [
    [1440, 900, false],
    [1024, 768, true],
    [390, 844, true],
    [320, 650, true],
  ]) {
    const p = await pageFor(browser, { width, height, touch }, errors, still);
    const press = async (b) => {
      if (touch) await b.tap();
      else await b.press("Enter");
    };
    for (const piece of ["strings", "pins"]) {
      const query = `configuration=demonte&macro=1&piece=${piece}`;
      await go(p, query);
      const reset = await camera(p);
      const labels = p.locator(".cord-views button");
      assert.equal(await labels.count(), piece === "strings" ? 5 : 1);
      for (const { name, query: q } of marks.filter((v) =>
        v.query.includes(`piece=${piece}`),
      )) {
        const button = p.getByRole("button", {
          name: `Cadrer · ${name}`,
          exact: true,
        });
        await press(button);
        await settle(p);
        if (!touch)
          assert.ok(await button.evaluate((b) => b === document.activeElement));
        const ok = await p.evaluate(() => {
          if (document.documentElement.scrollWidth > innerWidth) return false;
          return [...document.querySelectorAll(".cord-views button")].every(
            (b) => {
              const r = b.getBoundingClientRect();
              return (
                r.width >= 38 &&
                r.height >= 32 &&
                b.contains(
                  document.elementFromPoint(
                    r.left + r.width / 2,
                    r.top + r.height / 2,
                  ),
                )
              );
            },
          );
        });
        assert.ok(ok, `${name} hit target ${width}`);
        const frame = (await read(p)).frameData;
        const expected = new URLSearchParams(q)
          .get("cadre")
          .split(",")
          .map(Number);
        const values = [...frame.target, frame.az, frame.el, frame.zoom];
        assert.ok(
          values.every((n, i) =>
            i === 5
              ? n <= expected[i] + 1e-6
              : Math.abs(n - expected[i]) < 1e-6,
          ),
        );
        assert.equal((await read(p)).sound, false);
        const pose = await camera(p);
        for (const id of ["A", "C"]) {
          const toggle = p
            .locator(".rendering")
            .getByRole("button", { name: `${id} ·` });
          await press(toggle);
          await settle(p);
          identical(pose, await camera(p), name);
        }
        if (piece === "pins" || name === "La0") {
          // A small buffer may already be using the analytic profile.
          // Restoring must recover the actual starting detail in either case.
          const detail = (await read(p)).wireDetail;
          const field = piece === "pins" ? "pins" : "blocks";
          const action = async (label) => {
            await press(p.getByRole("button", { name: label, exact: true }));
            await settle(p);
          };
          for (const [hide, restore] of [
            ["Isoler", "Restaurer"],
            ["Masquée", "Visible"],
          ]) {
            await action(hide);
            assert.equal(await labels.count(), 0);
            if (hide === "Masquée")
              assert.equal((await read(p)).wireDetail[field], 0);
            await action(restore);
            assert.ok(await button.isVisible());
            assert.deepEqual((await read(p)).wireDetail, detail);
            identical(pose, await camera(p), `${name} ${restore}`);
          }
        }
      }
      if (!touch) {
        await p
          .getByRole("button", { name: "Réinitialiser la caméra" })
          .click();
        await settle(p);
        identical(reset, await camera(p), "reset");
        await p.goto(`${home}?${query}`);
        await p.waitForSelector("[data-ready=true]");
        await p.locator(".cord-views button").first().click();
        await p.waitForFunction(() => location.search.includes("cadre="));
        const q = new URL(p.url()).searchParams;
        const url = new URLSearchParams(
          marks.find((v) => v.query.includes(`piece=${piece}`)).query,
        );
        const frame = () => p.locator(".cord-views button").first();
        assert.deepEqual(
          q.get("cadre").split(",").map(Number),
          url.get("cadre").split(",").map(Number),
        );
        await p.reload();
        await frame().waitFor();
        await p.waitForSelector("[data-ready=true]");
        await p
          .getByRole("button", { name: "Réinitialiser la caméra" })
          .click();
        await p.waitForFunction(() => !location.search.includes("cadre="));
      }
    }
    await p.close();
    console.log(
      "6 camera shortcuts",
      width,
      height,
      touch ? "touch" : "keyboard",
      "OK",
    );
  }
}

// The same four tools are used after each change of display. At a grazing
// angle many strings can share one pixel. Exercise this case separately.
async function grazing() {
  const page = await pageFor(
    browser,
    { width: 1470, height: 830 },
    errors,
    still,
  );
  await capture(page, views[0].query);
  const original = await pixels(page);
  const report = await page.evaluate(async () => {
    const api = window.pianoVisit.api,
      base = api.read().frameData;
    const run = (frame) =>
      new Promise((resolve) => {
        api.after = () => {
          delete api.after;
          resolve({ ...api.read().wireDetail });
        };
        api.orbit(0, frame);
      });
    let count = 0,
      limited = 0,
      full = 0,
      soft = 0,
      flat = 0,
      peak = 0;
    for (const el of [0.02, 0.1, 0.2, 0.3, 0.5])
      for (const zoom of [10.5, 15, 20, 27])
        for (const az of [-1.83, -1.47, -1.19, -0.86, -0.38, 0.26]) {
          const current = await run({ ...base, el, az, zoom });
          count++;
          limited += current.limited;
          peak = Math.max(peak, current.blocks);
          if (!current.coverage) flat++;
          else if (current.coverage < 1) soft++;
          else full++;
        }
    await run(base);
    return { count, limited, full, soft, flat, peak };
  });
  await settle(page);
  console.log("grazing", report);
  assert.equal(report.limited, 0);
  assert.ok(report.flat && report.soft && report.full);
  assert.equal(difference(original, await pixels(page)).peak, 0);
  await page.close();
}

// The only check that can contact external hosts. Run explicitly with
// --review to allow the four credited images in addition to loopback.
async function review() {
  const url = "http://127.0.0.1:5709/";
  const p = await browser.newPage({
    locale: "fr-FR",
    hasTouch: true,
    isMobile: true,
    viewport: { width: 1440, height: 900 },
  });
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  const remote = new Set(views.map((v) => v.photo));
  let offline = false;
  await p.route("**/*", (route) => {
    const src = route.request().url();
    if (src.startsWith(url)) return route.continue();
    if (!remote.has(src)) errors.push(src);
    return !offline && remote.has(src) ? route.continue() : route.abort();
  });
  const reply = await p.goto(`${url}#filage`);
  assert.match(reply.headers()["x-robots-tag"], /noindex/);
  const sizes = await p.locator("section img").evaluateAll(async (images) =>
    Promise.all(
      images.map(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }),
    ),
  );
  assert.equal(sizes.length, 16);
  for (const [i, n] of notes.entries()) {
    const href = await p.locator("#notes tbody a").nth(i).getAttribute("href");
    assert.equal(href, `${app}?${n.query}&rendu=C`);
  }
  console.log("References and renders", JSON.stringify(sizes));
  const modal = p.locator("dialog");
  const open = modal.locator("a");
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 650],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    const tap = width < 1200;
    for (const v of views) {
      const section = p.locator(`#${v.id}`);
      const button = section.locator(".compare");
      if (tap) await button.tap();
      else await button.press("Enter");
      assert.ok(await modal.isVisible());
      const slider = modal.locator("input");
      assert.equal(await slider.inputValue(), "50");
      assert.ok(await slider.evaluate((x) => x === document.activeElement));
      if (tap) {
        const { x, y, width: w, height: h } = await slider.boundingBox();
        await p.touchscreen.tap(x + w * 0.72, y + h * 0.5);
        assert.ok(Number(await slider.inputValue()) > 60);
      } else {
        await p.keyboard.press("ArrowRight");
        assert.equal(await slider.inputValue(), "51");
      }
      for (const [key, value] of [
        ["End", "100"],
        ["Home", "0"],
      ]) {
        await slider.press(key);
        assert.equal(await slider.inputValue(), value);
        assert.ok(
          await modal.evaluate(
            (d) =>
              d.scrollWidth <= d.clientWidth + 1 &&
              document.documentElement.scrollWidth === innerWidth,
          ),
        );
      }
      for (const [index, pair] of [
        [4, "A/B"],
        [5, "B/C"],
        [6, "A/C"],
      ]) {
        const control = modal.locator(".modes button").nth(index);
        if (tap) await control.tap();
        else await control.press("Enter");
        const [left, right] = pair.split("/");
        for (const [selector, letter] of [
          ["#front", left],
          ["#after", right],
        ]) {
          const image = modal.locator(selector);
          assert.equal(
            await image.getAttribute("src"),
            `${v.id}-${letter}.webp`,
          );
          await image.evaluate((img) => img.decode());
        }
        assert.equal(
          await slider.evaluate((x) => x === document.activeElement),
          true,
        );
        assert.equal(
          await open.getAttribute("href"),
          `${app}?${v.query}&rendu=${right}`,
        );
      }
      for (const i of [1, 2, 3, 0]) {
        const b = modal.locator(".modes button").nth(i);
        if (tap) await b.tap();
        else await b.press("Enter");
        const img = modal.locator("#front");
        await img.evaluate((im) => im.decode());
        assert.equal(await b.getAttribute("aria-pressed"), "true");
        const href = await section
          .locator("figure")
          .nth(i)
          .locator("a")
          .first()
          .getAttribute("href");
        assert.equal(await open.getAttribute("href"), href);
        if (i === 0) assert.equal(href, v.source);
        else {
          const target = new URL(href);
          assert.equal(target.port, "5708");
          assert.equal(target.searchParams.get("rendu"), looks[i - 1]);
          for (const [key, value] of new URLSearchParams(v.query))
            assert.equal(target.searchParams.get(key), value);
        }
        assert.ok(
          await modal.evaluate(
            (d) =>
              d.scrollWidth <= d.clientWidth + 1 &&
              document.documentElement.scrollWidth === innerWidth &&
              d.querySelector("#front").clientWidth > 120,
          ),
          `width ${width}`,
        );
      }
      if (tap) await modal.locator("#close").tap();
      else {
        await p.keyboard.press("ArrowRight");
        assert.equal(
          await modal.locator(".modes [aria-pressed=true]").textContent(),
          "A",
        );
        await p.keyboard.press("Escape");
        assert.ok(await button.evaluate((b) => b === document.activeElement));
      }
      assert.equal(await modal.isVisible(), false);
    }
    console.log("Comparison", width, height, "OK");
  }
  offline = true;
  await p.reload();
  assert.equal(await p.locator(".photo:disabled").count(), 4);
  await p.locator(".compare").first().click();
  assert.ok(await modal.locator(".modes button").first().isDisabled());
  await modal
    .locator("img")
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  assert.equal(
    await modal
      .locator("img")
      .evaluateAll(
        (images) => images.filter((img) => img.naturalWidth > 0).length,
      ),
    2,
  );
  await p.close();
  console.log("Offline split OK");
}
try {
  if (process.argv.includes("--review")) await review();
  else if (process.argv.includes("--grazing")) await grazing();
  else if (process.argv.includes("--zoom")) await zoom();
  else if (process.argv.includes("--shortcuts")) await shortcuts();
  else if (process.argv.includes("--masks")) await masks();
  else if (process.argv.includes("--resources")) await resources();
  else if (process.argv.includes("--motion")) await motion();
  else if (process.argv.includes("--measure")) await measure();
  else if (process.argv.includes("--controls")) await controls();
  else await parity();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
