// All checks stay in memory except --board, which writes the twelve
// final paired WebPs once the reference and reversibility have passed.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { reviewBoard } from "./board-check.mjs";
import { views, stroke, app } from "../../docs/piano-v2/feutres-v284/views.mjs";
import {
  camera,
  devices,
  identical,
  launchBench,
  navigate,
  orbitRun,
  pageFor as open,
  settle,
  stats,
} from "./browser.mjs";
import {
  cyclePrograms,
  difference,
  exerciseLab,
  measureOrbits,
  motionAt,
  pixels,
  switchTo,
} from "./surface-check.mjs";

const home = `http://127.0.0.1:${Number(process.env.PIANO_PORT || new URL(app).port)}/`;
const pageFor = (b, size, errors, extra, origin = home) =>
  open(b, size, errors, extra, origin);
const witness = "http://127.0.0.1:5708/";
const errors = [],
  burst = process.env.PIANO_BURST === "1";
const browser = await launchBench(burst);
const still = { reducedMotion: "reduce" };
const selection = (process.env.PIANO_VIEWS || "").split(",").filter(Boolean);
const keep = (v) => !selection.length || selection.includes(v.id);
const read = (p) => p.evaluate(() => window.pianoVisit.api.read());
const go = (p, query, origin = home) => navigate(p, query, false, origin);

const looks = ["A", "B", "C"];
const contacts = {
  repos: 0,
  echappement: 0.34,
  frappe: 0.44,
  rebond: 0.54,
  relachement: 1,
};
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
const extra = [
  {
    id: "geste",
    query: "mode=comprendre&parcours=geste&phase=frappe&plan=action",
  },
  {
    id: "appui",
    query:
      "mode=comprendre&parcours=geste&plan=detail&detail=mute&phase=repos&reperes=0&cadre=-.04662,.899,.281,1.45,-.11,4.64",
  },
  {
    id: "impact",
    query:
      "mode=comprendre&parcours=geste&plan=detail&detail=strike&phase=frappe&reperes=0&cadre=-.03354,.885,.312,2.52,-.30,5.07",
  },
  {
    id: "filage",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2",
  },
  { id: "eclate", query: "configuration=eclate" },
  { id: "balayage", query: stroke("repos"), sweep: "gesture" },
  { id: "pleine", query: `${views[2].query}&grand=1` },
];
const cases = [...cabinet, ...views, ...extra];
async function motion() {
  const width = 960,
    height = 720;
  const page = await pageFor(browser, { width, height }, errors, still);
  for (const { id, query } of [...views, ...extra.slice(1, 3)].filter(keep)) {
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
  if (write)
    assert.ok(
      !selection.length && !verify,
      "Export the entire board in one pass",
    );
  const proofs = [];
  const size = { width: 1024, height: 768 };
  const p = await pageFor(browser, size, errors, still),
    old = await pageFor(browser, size, errors, still, witness);
  for (const view of cases.filter(
    (v) => keep(v) && !v.sweep && v.id !== "pleine",
  )) {
    const { id, query, crop } = view;
    await capture(old, query, witness);
    await capture(p, query);
    const pose = await camera(old);
    identical(pose, await camera(p), id);
    const renders = { A: await pixels(old), C: await pixels(p) };
    const baseline = await read(p),
      detail = baseline.wireDetail;
    assert.equal(detail.limited, 0);
    for (const look of ["A", "B", "C", "B", "A", "C"]) {
      await switchTo(p, look);
      identical(pose, await camera(p), id + look);
      const state = await read(p);
      assert.deepEqual(state.wireDetail, detail, "constant V2.8.3 C stringing");
      assert.equal(state.feltLook, look);
      assert.equal(state.phase, baseline.phase);
      assert.equal(state.lifter, baseline.lifter);
      identical(state.partWorld, baseline.partWorld, "fixed mounts");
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
    if (id === "filage") assert.ok(detail.blocks > 0);
    if (id === "ferme" || id === "clavier") assert.equal(bc.peak, 0);
    if (!view.photo) continue;
    assert.ok(ab.pixels > 1000, id);
    assert.ok(bc.pixels > 1000, id);
    if (!write && !verify) continue;
    for (const label of looks) {
      const url = new URL(
        `../../docs/piano-v2/feutres-v284/${id}-${label}.webp`,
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
  if (write) assert.equal(proofs.length, views.length * looks.length);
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
    (v) => keep(v) && ["couronne", "rangee", "etouffoir"].includes(v.id),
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
    Object.fromEntries([...cabinet, ...views].map((v) => [v.id, v.query])),
    looks,
    "C",
    true,
  );
}
async function strokeTest() {
  const size = devices.desktop;
  const page = await pageFor(browser, size, errors, still);
  await go(page, stroke("repos"));
  const pose = await camera(page);
  for (const [name, phase] of Object.entries(contacts)) {
    await go(page, `${stroke(name)}&rendu=C`);
    const state = await read(page);
    assert.equal(state.phase, phase, name);
    assert.equal(state.sound, false);
    assert.equal(state.feltLook, "C");
    identical(pose, await camera(page), `direct contact link ${name}`);
  }
  const stops = [0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 1];
  for (const phase of [...stops, ...[...stops].reverse()]) {
    await page.evaluate((t) => window.pianoVisit.go(t), phase);
    await settle(page);
    const base = await read(page);
    assert.equal(base.phase, phase);
    assert.equal(base.sound, false);
    assert.equal(Math.abs(base.gap) < 1e-6, phase === 0.44);
    if (phase === 0.44) assert.ok(base.clearance > 0 && base.lifter > 0);
    if (phase === 0 || phase === 1) assert.equal(base.lifter, 0);
    for (const look of looks) {
      await switchTo(page, look);
      const state = await read(page);
      identical(
        base.partWorld,
        state.partWorld,
        "Do4 before and after a switch",
      );
      identical(pose, await camera(page), "steady contact camera");
      assert.equal(state.lifter, base.lifter);
      assert.equal(state.phase, phase);
    }
    console.log(
      "Do4",
      phase,
      "gap/lift/jack",
      ...[base.gap, base.lifter, base.clearance].map((n) => n.toFixed(3)),
    );
  }
  await page.close();
}

async function studyControls() {
  for (const [layout, size] of Object.entries({
    desktop: devices.desktop,
    tablet: devices.tablet,
    mobile: devices.mobile,
    small: { ...devices.mobile, width: 320, height: 650 },
  })) {
    const page = await pageFor(browser, size, errors, still);
    const hit = async (locator) =>
      size.touch ? locator.tap() : locator.press("Enter");
    const choose = async (letter) => {
      const toggle = page.locator(".finish-toggle");
      if (
        (await toggle.isVisible()) &&
        !(await page.locator(".mast .rendering").isVisible())
      )
        await hit(toggle);
      const item = page
        .locator(".mast .rendering")
        .getByRole("button", { name: `${letter} ·` });
      await hit(item);
      assert.equal(await item.getAttribute("aria-pressed"), "true");
      if (!size.touch)
        assert.ok(await item.evaluate((n) => n === document.activeElement));
      const fits = await page.evaluate(() => {
        if (document.body.scrollWidth > innerWidth) return false;
        return [...document.querySelectorAll(".mast button")]
          .filter((b) => b.offsetWidth)
          .every((b) => {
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
          });
      });
      assert.ok(fits, `${layout} buttons overlap`);
    };
    await page.goto(`${home}?mode=comprendre&visite=premiere`);
    await page.locator("[data-lesson=geste]").waitFor();
    assert.equal(await page.locator(".rendering").count(), 0);
    for (const id of ["geste", "apres", "pedale"]) {
      const params =
        id === "geste"
          ? stroke("frappe")
          : id === "apres"
            ? "mode=comprendre&parcours=apres&etape=marteau&plan=detail"
            : "mode=comprendre&parcours=pedale";
      await go(page, params);
      const fixed = await camera(page);
      for (const look of looks) {
        await choose(look);
        await settle(page);
        identical(fixed, await camera(page), `${layout} ${id}`);
      }
    }
    await page.goto(
      `${home}?mode=comprendre&parcours=repetition&remontee=0.45`,
    );
    await page.locator("#rise").waitFor();
    const before = await page.locator("#score").textContent();
    for (const look of looks) {
      await choose(look);
      assert.equal(await page.locator("#rise").inputValue(), "45");
      assert.equal(await page.locator("#score").textContent(), before);
    }
    // Swap the finish during the second attempt. An early attempt must
    // still miss, and neither a swap nor resuming a step may count twice.
    for (const [rise, total] of [
      [10, 1],
      [45, 2],
      [100, 2],
    ]) {
      await hit(page.locator(`[data-rise="${rise}"]`));
      assert.equal(await page.locator("#score").textContent(), "1 frappe");
      for (let k = 0; k < (total === 1 ? 1 : 4); k++) {
        await hit(page.locator("#go"));
        const count = await page.locator("#score").textContent();
        await choose(looks[(k + total) % 3]);
        assert.equal(await page.locator("#score").textContent(), count);
      }
      assert.equal(
        await page.locator("#score").textContent(),
        total === 1 ? "1 frappe" : "2 frappes",
      );
    }
    await hit(page.locator("#summary"));
    assert.equal(await page.locator("#cases article").count(), 3);
    await hit(page.locator("#dismiss"));
    for (const q of [
      "parcours=registres",
      "parcours=repetition&comparatif=1",
      "parcours=geste&plan=coupe",
      "parcours=geste&diagramme=1",
    ]) {
      await page.goto(`${home}?mode=comprendre&${q}`);
      await page.waitForSelector("[data-ready=true]");
      assert.equal(await page.locator(".rendering").count(), 0, q);
    }
    await page.close();
    console.log(
      layout,
      "five lessons, reduced motion, fallback, controls and silent replay OK",
    );
  }
}

// Compare with the previous *build* as well as the live A shader. Alternate
// the same three idle contexts so clock changes affect all three versions.
async function benchmarkWitness({ id, query, sweep }) {
  const size = devices[process.env.PIANO_LAYOUT || "desktop"];
  const pages = new Map(),
    data = new Map();
  let reference;
  const contexts = [
    ["T", witness, "C"],
    ["A", home, "A"],
    ["C", home, "C"],
  ];
  // Isolate context creation order from the six measurement orders.
  if (process.env.PIANO_REVERSE === "1") contexts.reverse();
  for (const [label, origin, look] of contexts) {
    const p = await pageFor(browser, size, errors, {}, origin);
    await go(p, `${query}&rendu=${look}`, origin);
    const pose = await camera(p);
    reference ??= pose;
    identical(reference, pose, label);
    const { frameData: anchor } = await read(p);
    await orbitRun(p, 24, 0, anchor, sweep);
    await settle(p);
    pages.set(label, { p, anchor });
    data.set(label, []);
  }
  for (const order of ["TAC", "CAT", "ACT", "TCA", "CTA", "ATC"]) {
    for (const label of order) {
      const { p, anchor } = pages.get(label);
      await p.bringToFront();
      const run = await orbitRun(p, 90, 24, anchor, sweep);
      assert.ok(run.ext);
      await settle(p);
      identical(reference, await camera(p), label);
      data.get(label).push(run.samples.slice(1));
    }
  }
  for (const [label, series] of data) {
    const rows = series.flat();
    const metric = (key, samples = rows) => stats(samples.map((s) => s[key]));
    const i = metric("interval"),
      g = metric("gpu");
    console.log(
      "witness",
      id,
      label,
      JSON.stringify({
        frames: rows.length,
        buffer: reference.buffer,
        gpu50: g.median,
        gpu95: g.p95,
        fps: 1000 / i.mean,
        i95: i.p95,
        draws: metric("draws").median,
        triangles: metric("triangles").median,
        blocks: series.map((block) => +metric("gpu", block).p95.toFixed(2)),
      }),
    );
    await pages.get(label).p.close();
  }
}

async function measure() {
  await measureOrbits(browser, errors, home, cases.filter(keep), (a, c, id) => {
    assert.equal(c.draws, a.draws, id);
    assert.ok(c.triangles <= a.triangles + 40000, id);
  });
}

try {
  if (process.argv.includes("--review"))
    await reviewBoard(browser, errors, {
      url: "http://127.0.0.1:5711/",
      app,
      views,
      section: "contacts",
      examples: Object.keys(contacts).map(stroke),
    });
  else if (process.argv.includes("--witness")) {
    for (const view of selection.length ? cases.filter(keep) : [cabinet[0]])
      await benchmarkWitness(view);
  } else if (process.argv.includes("--measure")) await measure();
  else if (process.argv.includes("--controls")) await controls();
  else if (process.argv.includes("--resources")) await resources();
  else if (process.argv.includes("--motion")) await motion();
  else if (process.argv.includes("--stroke")) await strokeTest();
  else if (process.argv.includes("--lessons")) await studyControls();
  else await parity();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
