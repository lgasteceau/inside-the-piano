import assert from "node:assert/strict";
import { launch, pageFor, home } from "./browser.mjs";
import { meters } from "../grand-key/sound-probe.mjs";

const browser = await launch();
const witness = "http://127.0.0.1:5699/";
const rows = [];
async function run(origin, route) {
  const errors = [];
  const p = await pageFor(
    browser,
    { width: 1440, height: 900 },
    errors,
    {},
    origin,
  );
  const gallery = route === "galerie" || process.argv.includes("--cards");
  await p.addInitScript(meters);
  await p.addInitScript(() => {
    let contexts = 0;
    const durations = [];
    new PerformanceObserver((list) =>
      durations.push(...list.getEntries().map((e) => e.duration)),
    ).observe({ type: "longtask" });

    const seen = new WeakSet();
    const proto = HTMLCanvasElement.prototype,
      get = proto.getContext;
    proto.getContext = function (...args) {
      const gl = get.apply(this, args);
      if (gl instanceof WebGL2RenderingContext && !seen.has(gl)) {
        contexts++;
        seen.add(gl);
      }
      return gl;
    };
    window.sizes = () => {
      const r = performance.getEntriesByType("resource");
      const bytes = (items) =>
        items.reduce((n, item) => n + item.encodedBodySize, 0);
      return {
        js: bytes(r.filter((e) => e.name.endsWith(".js"))),
        bytes: bytes(r),
        contexts,
        longest: Math.max(0, ...durations),
      };
    };
    addEventListener(
      "click",
      () => {
        window.clicked = performance.now();
      },
      true,
    );
    addEventListener(
      "keydown",
      () => {
        window.pressed = performance.now();
      },
      true,
    );
  });
  await p.goto(
    origin +
      "?mode=comprendre&" +
      (gallery ? "visite=premiere" : `parcours=${route}`),
    { waitUntil: "commit" },
  );
  const row = { origin, route };
  async function scene() {
    await p.waitForFunction(
      () =>
        document.querySelector("[data-ready=true] canvas") &&
        (document.querySelector(".heading .opener")?.dataset.course !==
          "repetition" ||
          document.querySelector(".stage")?.shadowRoot?.querySelector("#go")),
    );
    return p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() =>
            r({
              ready: performance.now() - (window.clicked || 0),
              ...window.sizes(),
            }),
          ),
        ),
    );
  }
  if (gallery) {
    await p.waitForFunction(
      () => document.querySelectorAll("[data-lesson]").length === 5,
    );
    Object.assign(
      row,
      await p.evaluate(async () => {
        await Promise.all([...document.images].map((img) => img.decode()));
        await document.fonts.ready;
        return new Promise((r) =>
          requestAnimationFrame(() =>
            r({ ready: performance.now(), ...window.sizes() }),
          ),
        );
      }),
    );
    assert.equal(row.contexts, 0);
    const id = route === "galerie" ? "geste" : route;
    await p.locator(`[data-lesson="${id}"]`).click();
    const first = await scene();
    row.click = first.ready;
    row.maxAfter = first.longest;
    row.extra = first.js - row.js;
  } else {
    Object.assign(row, await scene());
    if (route === "pedale") {
      await p.evaluate(() => window.mix.arm(1));
      await p.locator(".do-key").press("Enter");
      await p.waitForFunction(() =>
        window.mix.samples.some((s) => s.peak > 0.0005),
      );
      Object.assign(
        row,
        await p.evaluate(() => ({
          audio: performance.now() - window.pressed,
          extra: window.sizes().js,
        })),
      );
      row.extra -= row.js;
      await p.locator(".do-key").press("Enter");
    }
  }
  assert.deepEqual(errors, []);
  await p.close();
  rows.push(row);
  console.log(JSON.stringify(row));
}
try {
  console.log(await browser.version());
  for (const route of [
    ...(process.argv.includes("--cards") ? [] : ["galerie"]),
    "geste",
    "apres",
    "pedale",
    "registres",
    "repetition",
  ]) {
    for (const origin of [
      witness,
      home,
      home,
      witness,
      witness,
      home,
      home,
      witness,
    ])
      await run(origin, route);
    for (const origin of [witness, home]) {
      const group = rows.filter(
        (r) => r.origin === origin && r.route === route,
      );
      const summary = {};
      for (const k of Object.keys(group[0]).slice(2)) {
        const a = group.map((row) => row[k]).sort((a, b) => a - b);
        summary[k] = [Math.round((a[1] + a[2]) / 2), Math.round(a[3])];
      }
      console.log("median/max", origin, route, JSON.stringify(summary));
    }
  }
} finally {
  await browser.close();
}
