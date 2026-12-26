// No persistent captures. --board is the only mode that writes the eight
// paired, reduced WebPs, after pixel and camera registration checks.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { views } from "../../docs/piano-v2/interieur-v282/views.mjs";
import {
  camera,
  devices,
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
import {
  difference,
  exerciseLab,
  motionAt,
  pixels,
  switchTo,
} from "./surface-check.mjs";

const witness = "http://127.0.0.1:5704/";
const errors = [],
  burst = process.env.PIANO_BURST === "1";
const browser = await launchBench(burst);
const still = { reducedMotion: "reduce" };
const selection = (process.env.PIANO_VIEWS || "").split(",").filter(Boolean);
const keep = (v) => !selection.length || selection.includes(v.id);
const read = (p) => p.evaluate(() => window.pianoVisit.api.read());
const go = (p, query, origin = home) => navigate(p, query, false, origin);

async function motion() {
  const width = 960,
    height = 720;
  const page = await pageFor(browser, { width, height }, errors, still);
  for (const { id, query } of views.filter(keep)) {
    await page.setViewportSize({ width, height });
    await go(page, `capture&${query}`);
    const anchor = (await read(page)).frameData;
    for (const look of ["C", "interieur"]) {
      await switchTo(page, look);
      await motionAt(page, anchor, width, height, id, look);
    }
  }
  await page.close();
}
async function parity() {
  const write = process.argv.includes("--board"),
    verify = process.argv.includes("--verify-board");
  const proofs = [];
  for (const view of [
    ...views,
    { id: "ouvert", query: "cadre=-.156,.722,.21,.646,.263,.96" },
    {
      id: "ferme",
      query: "configuration=ferme&cadre=.015,.503,.115,-.69,.154,.79",
    },
    {
      id: "clavier",
      query: "piece=keys&macro=1&cadre=0,.811,.642,.613,.331,1.58",
    },
  ].filter(keep)) {
    const { id, query, portrait } = view;
    const size = { width: 1024, height: portrait ? 1430 : 768 };
    const p = await pageFor(browser, size, errors, still);
    const old = await pageFor(browser, size, errors, still, witness);
    for (const [page, origin] of [
      [old, witness],
      [p, home],
    ]) {
      await go(page, `capture&${query}`, origin);
      await page.addStyleTag({
        content: ".heading { visibility:hidden!important }",
      });
    }
    const pose = await camera(old);
    identical(pose, await camera(p), id);
    const original = await pixels(old),
      candidate = await pixels(p);
    const resources = (await read(p)).memory;
    assert.deepEqual(resources, (await read(old)).memory, id);
    const references = { C: original, interieur: candidate };
    // Visit A and B in reverse order in the witness so that the two
    // sessions cannot accidentally agree through identical cache state.
    for (const look of ["B", "A"]) {
      await switchTo(old, look);
      identical(pose, await camera(old), id + look);
      references[look] = await pixels(old);
    }
    for (const look of ["C", "A", "B", "C", "interieur"]) {
      await switchTo(p, look);
      identical(pose, await camera(p), id + look);
      const delta = difference(references[look], await pixels(p));
      assert.equal(delta.peak, 0, `${id} ${look} disagrees with reference`);
    }
    await p.close();
    await old.close();
    const change = difference(original, candidate);
    console.log(id, change, resources);
    if (id === "ferme" || id === "clavier")
      assert.ok(change.peak <= 1, `${id} exterior should not change`);
    if (view.photo) {
      assert.ok(change.pixels > 10000, `${id} should change`);
      if (!write && !verify) continue;
      for (const [suffix, buf] of [
        ["281", original],
        ["282", candidate],
      ]) {
        const url = new URL(
          `../../docs/piano-v2/interieur-v282/${id}-${suffix}.webp`,
          import.meta.url,
        );
        const webp = await sharp(buf, { raw: { ...size, channels: 3 } })
          .resize(portrait ? 560 : 784)
          .webp({ quality: 89, effort: 5 })
          .toBuffer();
        proofs.push({ url, webp });
      }
    }
  }
  assert.deepEqual(errors, []);
  for (const { url, webp } of proofs) {
    if (write) await writeFile(url, webp);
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
// Two independent builds. The order alternates and both cameras return to
// exactly the same anchor before the next orbit. No readPixels in this path.
async function measure() {
  const layout = process.env.PIANO_LAYOUT || "desktop";
  // A negative control keeps the second build but selects the reference
  // finish in it. It is intentionally excluded from candidate timings.
  const control = process.env.PIANO_CONTROL === "1";
  if (control) console.log("Calibration only: both builds use C");
  const device = devices[layout];
  const versions = {};
  for (const [id, url] of [
    ["C", witness],
    ["I", home],
  ])
    versions[id] = await pageFor(browser, device, errors, {}, url);
  const orders = (process.env.PIANO_ORDERS || "CI,IC,IC,CI").split(",");
  const repeats = Number(process.env.PIANO_REPEATS || 3);
  assert.ok(
    Number.isInteger(repeats) &&
      repeats > 0 &&
      orders.every((o) => o === "IC" || o === "CI"),
  );
  const frames = Number(process.env.PIANO_FRAMES || 90),
    warm = 24;
  const cases = [
    { id: "ouvert", query: "cadre=-.156,.722,.21,.646,.263,.96" },
    {
      id: "ferme",
      query: "configuration=ferme&cadre=.015,.503,.115,-.69,.154,.79",
    },
    ...views,
    {
      id: "clavier",
      query: "piece=keys&macro=1&cadre=0,.811,.642,.613,.331,1.58",
    },
  ];
  for (const { id, query } of cases.filter(keep)) {
    const { C, I } = versions;
    await go(C, query, witness);
    await go(I, control ? `${query}&rendu=C` : query);
    const old = await read(C),
      current = await read(I);
    const pose = await camera(C);
    identical(pose, await camera(I), id);
    assert.deepEqual(old.memory, current.memory, id);
    const gpu = await renderer(C);
    assert.deepEqual(gpu, await renderer(I));
    // A turn can expose a finish culled at the anchor. Include those
    // resources in both inventories before checking for drift.
    for (const p of [C, I]) {
      await orbitRun(p, 24, 0, old.frameData);
      await settle(p);
      identical(pose, await camera(p), `${id} after preflight`);
    }
    const { memory } = await read(C);
    assert.deepEqual(memory, (await read(I)).memory, id);
    console.log(
      id,
      layout,
      gpu.renderer,
      pose.buffer,
      "direct",
      old.memory,
      "warm",
      memory,
    );
    const results = { C: [], I: [] },
      blocks = { C: [], I: [] };
    for (const order of orders)
      for (const letter of order) {
        const p = versions[letter];
        const block = [];
        for (let i = 0; i < repeats; i++) {
          const run = await orbitRun(p, frames, warm, old.frameData);
          assert.ok(run.ext, "GPU timer required");
          assert.deepEqual(run.memory, memory);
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
    for (const k of ["draws", "triangles"]) {
      assert.deepEqual(
        results.C.map((r) => r[k]),
        results.I.map((r) => r[k]),
        `${id} ${k}`,
      );
    }
    for (const [letter, series] of Object.entries(results)) {
      const p = versions[letter],
        n = (await read(p)).frame;
      await p.waitForTimeout(1000);
      assert.equal((await read(p)).frame, n, "no idle frames");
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
  for (const p of Object.values(versions)) await p.close();
}
async function controls() {
  await exerciseLab(
    browser,
    errors,
    home,
    Object.fromEntries(views.map((v) => [v.id, v.query])),
    ["A", "B", "C", "interieur"],
    "interieur",
  );
  const p = await pageFor(browser, devices.desktop, errors, still);
  const table = views.find((v) => v.id === "table");
  await go(p, table.query);
  const nav = () => p.evaluate(() => window.pianoVisit.nav);
  const masks = (await nav()).masks;
  const before = await camera(p);
  assert.equal(masks.join(""), "022000002");
  const choose = async (name) => {
    await p.getByRole("button", { name, exact: true }).click();
    await settle(p);
  };
  await choose("Isoler");
  assert.ok((await nav()).isolated);
  const pose = await camera(p);
  for (const look of ["C", "interieur"]) {
    await switchTo(p, look);
    identical(pose, await camera(p), "isolated board");
    assert.ok((await read(p)).groups.some((x) => x.includes("soundboard")));
    assert.equal(await p.locator(".states button:disabled").count(), 3);
  }
  await choose("Restaurer");
  assert.deepEqual((await nav()).masks, masks);
  identical(before, await camera(p), "restored board");
  await go(p, views[0].query);
  for (const mask of [1, 2, 0]) {
    await p.locator(".states button").nth(mask).click();
    await settle(p);
    for (const look of ["C", "interieur"]) {
      await switchTo(p, look);
      assert.equal((await nav()).masks[1], mask);
    }
  }
  for (const look of ["C", "interieur"]) {
    await go(
      p,
      "mode=comprendre&parcours=apres&etape=table&plan=detail&phase=tenue&rendu=" +
        look,
    );
    const state = await read(p);
    assert.ok(Math.abs(state.frameOpacity - 0.14) < 1e-5);
    assert.ok(state.groups.some((g) => g.includes("soundboard")));
    assert.equal(state.phase, 0.65);
    assert.equal(state.sound, false);
    assert.equal(await p.locator(".reference button:visible").count(), 2);
    assert.equal(await p.locator(".rendering").count(), 0);
    await choose("Observer");
    assert.equal(
      await p.evaluate(() => window.pianoVisit.rendering.getState()),
      look,
    );
  }
  await p.close();
  console.log("Masking, isolation, bridge references, Do4 hold and return OK");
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
    [views[0], ["000000000", "002000002", "001000001", "000000000"]],
    [views[1], ["022000002", "012000002", "002000002", "022000002"]],
    [views[2], ["000000000", "000000002", "002000000", "000000000"]],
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
      if (mask === settings[0]) {
        assert.equal(difference(changed, initial).peak, 0, `${v.id} restore`);
        continue;
      }
      assert.ok(difference(changed, initial).pixels > 1000);
      await entry(direct, q.toString());
      identical(pose, await camera(direct), `${v.id} direct`);
      const immediate = difference(changed, await pixels(direct));
      assert.equal(immediate.peak, 0, `${v.id} direct ${mask}`);
      for (const id of ["C", "interieur"]) await switchTo(page, id);
      const restored = difference(changed, await pixels(page));
      assert.equal(restored.peak, 0, `${v.id} after C ${mask}`);
    }
    console.log(
      "Matched live, direct, C/C+ and restored masks",
      v.id,
      settings.join(" / "),
    );
  }
  await page.close();
  await direct.close();
}
// Count live WebGL handles, including programs hidden by renderer.info.
// Instrumented separately so none of these wrappers affect orbital timings.
async function resources() {
  const p = await pageFor(browser, devices.desktop, errors, still);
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
  const first = process.env.PIANO_FIRST || "C";
  assert.ok(["C", "interieur"].includes(first));
  await go(p, `${views[0].query}&rendu=${first}`);
  const pose = await camera(p);
  const initial = await p.evaluate(() => window.liveGL);
  const result = await p.evaluate(async (first) => {
    const v = window.pianoVisit;
    const order = first === "C" ? ["interieur", "C"] : ["C", "interieur"];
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
  }, first);
  for (const id of ["interieur", "C"]) {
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
  await p.close();
}
// The only check that can contact external hosts. Run explicitly with
// --review to allow the four credited images in addition to loopback.
async function review() {
  const url = "http://127.0.0.1:5707/";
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
  const reply = await p.goto(`${url}#table`);
  assert.match(reply.headers()["x-robots-tag"], /noindex/);
  const sizes = await p.locator("section img").evaluateAll(async (images) =>
    Promise.all(
      images.map(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }),
    ),
  );
  assert.equal(sizes.length, 12);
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
      for (const i of [1, 2, 0]) {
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
          assert.equal(target.port, i === 1 ? "5704" : "5706");
          assert.equal(
            target.searchParams.get("rendu"),
            i === 1 ? "C" : "interieur",
          );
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
          "C",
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
