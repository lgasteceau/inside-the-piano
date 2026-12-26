// Timing uses actual DOM input and normal URLs. No inspect, capture, forced
// shader warm-up, GPU readback, video or persistent browser profile.
import assert from "node:assert/strict";
import sharp from "sharp";
import { devices, home, launch, pageFor, stats } from "./browser.mjs";

// An independent mode for the actual pixels in the ordinary viewport.
// Never interleave screenshots with the click timing runs.
const visibility = process.argv.includes("--visibility");
async function sample(page) {
  const shot = await page.locator(".stage").screenshot();
  return sharp(shot).removeAlpha().raw().toBuffer();
}
function compare(a, b) {
  assert.equal(a.length, b.length);
  let changed = 0,
    aboveEight = 0,
    peak = 0;
  for (let i = 0; i < a.length; i += 3) {
    const d = Math.max(
      Math.abs(a[i] - b[i]),
      Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]),
    );
    if (d) changed++;
    if (d >= 8) aboveEight++;
    peak = Math.max(peak, d);
  }
  return { area: a.length / 3, changed, aboveEight, peak };
}
const witness = "http://127.0.0.1:5708/";
const tests = [
  ["ouvert", "mode=observer", witness, "A", "B"],
  ["ouvert", "mode=observer", home, "A", "B"],
  ["ouvert", "mode=observer", witness, "C", "A"],
  ["ouvert", "mode=observer", home, "C", "A"],
  ["ouvert", "mode=observer", witness, "C", "B"],
  ["ouvert", "mode=observer", home, "C", "B"],
  [
    "frappe",
    "mode=comprendre&plan=detail&detail=strike&phase=frappe",
    home,
    "C",
    "B",
  ],
  [
    "frappe",
    "mode=comprendre&plan=detail&detail=strike&phase=frappe",
    home,
    "C",
    "A",
  ],
  [
    "frappe",
    "mode=comprendre&plan=detail&detail=strike&phase=frappe",
    home,
    "A",
    "B",
  ],
];

function monitor() {
  const gl = WebGL2RenderingContext.prototype;
  const info = { last: 0, programs: 0, draws: 0, times: [], pending: null };
  window.workshop = info;
  const link = gl.linkProgram;
  gl.linkProgram = function (...args) {
    info.programs++;
    return link.apply(this, args);
  };
  window.addEventListener(
    "click",
    (event) => {
      if (!event.isTrusted || !event.target.closest(".rendering button"))
        return;
      info.pending = { start: performance.now(), programs: info.programs };
    },
    true,
  );
  for (const name of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
  ]) {
    const original = gl[name];
    gl[name] = function (...args) {
      const result = original.apply(this, args);
      if (!this.canvas.closest?.(".stage")) return result;
      info.draws++;
      info.last = performance.now();
      const request = info.pending;
      if (request) {
        info.pending = null;
        // Upper proxy for reaching a new tick after submitting a draw.
        // Does not read the display panel or time the compositor.
        requestAnimationFrame(() => {
          info.times.push({
            next: performance.now() - request.start,
            submit: info.last - request.start,
            programs: info.programs - request.programs,
          });
        });
      }
      return result;
    };
  }
}
async function run(b, device, [name, query, url, initial, next], errors) {
  const page = await pageFor(b, device, errors, {}, url);
  try {
    await page.addInitScript(monitor);
    const start = initial === "C" ? "" : `&rendu=${initial}`;
    await page.goto(`${url}?${query}${start}`);
    await page.waitForSelector("[data-ready=true]");
    await page.waitForFunction(
      () =>
        !window.pianoVisit &&
        window.workshop.draws > 0 &&
        performance.now() - window.workshop.last >= 240,
    );
    const choose = (letter) =>
      page
        .locator(".mast .rendering")
        .getByRole("button", { name: `${letter} ·` });
    assert.equal(await choose(initial).getAttribute("aria-pressed"), "true");
    const reference = visibility && (await sample(page));
    for (const [i, letter] of [next, initial, next].entries()) {
      if (device.touch) await choose(letter).tap();
      else await choose(letter).click();
      await page.waitForFunction(
        (n) => window.workshop.times.length === n,
        i + 1,
      );
      assert.equal(await choose(letter).getAttribute("aria-pressed"), "true");
      assert.equal(
        new URL(page.url()).searchParams.get("rendu") ?? "C",
        letter,
      );
      await page.waitForFunction(
        () => performance.now() - window.workshop.last >= 65,
      );
      if (visibility) {
        const diff = compare(reference, await sample(page));
        if (i === 0)
          console.log("visible", new URL(url).port, name, initial + next, diff);
        if (i === 1) assert.equal(diff.peak, 0, "visually reversible");
      }
    }
    const [first, , warm] = await page.evaluate(() => window.workshop.times);
    return {
      key: [new URL(url).port, name, initial + next].join("/"),
      first,
      warm,
    };
  } finally {
    await page.close();
  }
}

const device = devices[process.env.PIANO_LAYOUT || "desktop"];
const rounds = visibility ? 1 : Number(process.env.PIANO_REPEATS || 4);
assert.ok(Number.isInteger(rounds) && rounds > 0);
const b = await launch(),
  errors = [],
  data = new Map();
try {
  for (let i = 0; i < rounds; i++) {
    for (const test of i % 2 ? [...tests].reverse() : tests) {
      const row = await run(b, device, test, errors);
      if (!data.has(row.key)) data.set(row.key, []);
      data.get(row.key).push(row);
    }
  }
  if (!visibility)
    for (const [key, rows] of data) {
      const metric = (when, field) => rows.map((r) => r[when][field]);
      const median = (when, field) =>
        stats(metric(when, field)).median.toFixed(1);
      console.log(
        "switch",
        key,
        "first ms",
        metric("first", "next")
          .map((n) => n.toFixed(1))
          .join(","),
        "median first/warm",
        median("first", "next"),
        median("warm", "next"),
        "links",
        metric("first", "programs").join(","),
      );
    }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
