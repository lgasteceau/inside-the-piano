// Run against the local V2 build. No captures, audio files or server retained.
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import { launch, pageFor } from "./browser.mjs";
import { preview } from "./serve.mjs";

const { origin, server } = await preview();
const errors = [];
const lesson = `${origin}/?mode=comprendre&parcours=pedale`;
const left = ".pedal-choice button:first-child";
const right = ".pedal-choice button:last-child";
const notes = [
  ["A0", 1, 1],
  ["C3", 2, 2],
  ["C4", 3, 2],
  ["A5", 3, 2],
];
async function visit(browser, width, height) {
  const touch = width <= 1024;
  const p = await pageFor(
    browser,
    { width, height, touch, dpr: 1 },
    errors,
    { reducedMotion: "reduce", serviceWorkers: "block" },
    `${origin}/`,
  );
  const files = [];
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    files.push(url.pathname);
    return route.continue();
  });
  await p.addInitScript(meters, true);
  const click = async (selector) => {
    const el = p.locator(selector);
    if (touch) await el.tap();
    else await el.press("Enter");
  };
  return { p, files, click };
}

// Measure the actual projected tangencies rather than relying solely on labels.
function diagram() {
  const svg = document.querySelector(".soft-section");
  const point = (el, y = 0) => {
    const { x, y: py } = new DOMPoint(0, y).matrixTransform(el.getCTM());
    return [x, py];
  };
  const group = (sel) => [...svg.querySelectorAll(sel)];
  return {
    wires: group(".fixed-wires > g > ellipse:first-child").map((el) =>
      point(el, el.ry.baseVal.value),
    ),
    hits: group(".soft-hit").map((el) => point(el)),
    head: point(svg.querySelector(".soft-head")),
    row: document.querySelector(".soft-carriage").getCTM().e,
    overflow: document.documentElement.scrollWidth - innerWidth,
    instant: svg.closest("figure").dataset.instant,
    animations: document.getAnimations().length,
  };
}
async function contacts(browser, width, height) {
  const { p, files, click } = await visit(browser, width, height);
  try {
    await p.goto(`${lesson}&cote=gauche`);
    await p.waitForSelector(".soft-section");
    await p.evaluate(() => document.fonts.ready);
    assert.ok((await p.title()).includes("Pédale douce"));
    assert.equal(await p.locator("canvas, .do-key, .rendering").count(), 0);
    for (const [id, count, reduced] of notes) {
      await click(`[data-note="${id}"]`);
      let base;
      for (const down of [false, true]) {
        if (
          (await p.locator(".soft-foot").getAttribute("aria-pressed")) !==
          String(down)
        )
          await click(".soft-foot");
        for (const at of ["repos", "frappe", "rebond"]) {
          await click(`.soft-times [data-instant="${at}"]`);
          const m = await p.evaluate(diagram);
          assert.equal(m.instant, at);
          assert.equal(m.animations, 0);
          assert.equal(m.overflow, 0);
          assert.equal(m.wires.length, count);
          base ??= m;
          assert.deepEqual(m.wires, base.wires);
          assert.equal(m.head[0] > base.head[0], down);
          assert.equal(m.row > base.row, down);
          const hit = at === "frappe" ? (down ? reduced : count) : 0;
          assert.equal(m.hits.length, hit);
          for (const [i, [x, y]] of m.wires.slice(count - hit).entries()) {
            assert.ok(Math.hypot(m.hits[i][0] - x, m.hits[i][1] - y) < 0.01);
            assert.ok(Math.abs(m.head[1] - y) < 0.01);
          }
          if (!hit) assert.ok(m.head[1] > m.wires[0][1]);
        }
      }
    }
    await p.waitForURL(/touche=A5.*instant=rebond/);
    const saved = p.url();
    await p.goto(`${origin}/?mode=comprendre`);
    await p.waitForSelector(".soft-section");
    assert.equal(p.url(), saved);
    assert.equal(
      await p.locator("[data-note=A5][aria-pressed=true]").count(),
      1,
    );
    await click(".soft-context button");
    const text = await p.locator("dialog[open]").textContent();
    for (const term of [
      "t = 0",
      "Kawai",
      "Yamaha",
      "une corde frappée sur deux",
      "Estonia-Minion",
    ])
      assert.ok(text.includes(term), term);
    await p.keyboard.press("Escape");
    assert.deepEqual(
      files.filter((f) => /\.mp3$|do4-runtime|PianoScene|three-module/.test(f)),
      [],
    );
    assert.deepEqual(
      await p.evaluate(() => [
        window.mix.events.length,
        window.mix.contexts.length,
      ]),
      [0, 0],
    );
    console.log(width, height, "24 poses, contacts, reprise, sans audio ni 3D");
    if (width === 1366) {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await click(".soft-foot");
      await p.waitForFunction(() =>
        document
          .getAnimations()
          .some((a) => a.effect.target.matches(".soft-carriage")),
      );
      await p.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished)),
      );
      await p.emulateMedia({ reducedMotion: "reduce" });
    }
    await p.goto(`${origin}/?mode=anatomie&piece=lyre&diagramme=1`);
    await click(".pedal-links button:first-child");
    await p.waitForSelector(".soft-foot");
    assert.equal(
      await p.evaluate(() => document.activeElement?.textContent),
      "Douce",
    );
    await click(".soft-notes [data-note=C3]");
    await click(".mast nav button:nth-child(2)");
    assert.ok(await p.locator(".pedal-links").isVisible());
    await click(".mast nav button:last-child");
    assert.equal(
      await p.locator("[data-note=C3]").getAttribute("aria-pressed"),
      "true",
    );
    await click(right);
    await p.waitForSelector(".do-key");
    assert.equal(
      await p.locator(".do-pedal").getAttribute("aria-pressed"),
      "false",
    );
    await click(left);
    assert.equal(
      await p.locator("[data-note=C3]").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      files.some((f) => f.endsWith(".mp3")),
      false,
    );
  } finally {
    await p.close();
  }
}

async function keyboard(browser) {
  const { p, click, files } = await visit(browser, 1366, 768);
  try {
    await p.goto(`${origin}/?mode=comprendre&visite=premiere&diagramme=1`);
    const cards = p.locator("[data-lesson]");
    await cards.first().waitFor();
    assert.deepEqual(
      await cards.evaluateAll((els) => els.map((e) => e.dataset.lesson)),
      ["geste", "apres", "pedale", "registres", "repetition"],
    );
    assert.ok(!files.some((f) => f.includes("SoftPedal")));
    await click("[data-lesson=pedale]");
    await p.waitForSelector(".do-key");
    await click(left);
    const main = p.locator("[data-workspace]");
    await main.press("Escape");
    await main.press("p");
    await main.press("k");
    await main.press("2");
    await p.waitForURL(/touche=C3.*decalage=1.*instant=frappe/);
    const before = p.url();
    await main.press("?");
    await p.waitForSelector("dialog[open] .bindings");
    assert.match(await p.locator("dialog[open]").textContent(), /pédale douce/);
    await p.locator("dialog[open] input[type=checkbox]").press("Space");
    await p.keyboard.press("Escape");
    assert.equal(
      await p.evaluate(() =>
        document.activeElement?.hasAttribute("data-workspace"),
      ),
      true,
    );
    for (const key of ["p", "k", "4", "n", "?"]) await main.press(key);
    assert.equal(await p.locator("dialog[open]").count(), 0);
    assert.equal(p.url(), before);
    assert.equal(
      await p.locator(".soft-foot").getAttribute("aria-keyshortcuts"),
      null,
    );
    await click(".shortcut-link");
    await p.locator("dialog[open] input[type=checkbox]").press("Space");
    await p.keyboard.press("Escape");
    assert.equal(
      await p.evaluate(() => document.activeElement?.className),
      "shortcut-link",
    );
    await p.locator(".brand").press("p");
    assert.equal(p.url(), before);
    await p.locator(".soft-foot").press("Space");
    await p.waitForURL(/decalage=0/);
    await main.press("o");
    await p.waitForSelector("[data-mode=observer]");
    await main.press("c");
    await p.waitForSelector(".soft-section");
    assert.equal(
      await p.locator("[data-note=C3]").getAttribute("aria-pressed"),
      "true",
    );
    assert.ok(!files.some((f) => /\.mp3$|do4-runtime/.test(f)));
    console.log(
      "Galerie, raccourcis, désactivation, focus et retour par Observer OK",
    );
  } finally {
    await p.close();
  }
}

async function sound(browser) {
  const { p, click, files } = await visit(browser, 1366, 768);
  try {
    let unlock;
    const pending = new Promise((resolve) => {
      unlock = resolve;
    });
    await p.route("**/C4.mp3", async (r) => {
      await pending;
      await r.fallback();
    });
    const request = p.waitForRequest("**/C4.mp3");
    await p.goto(`${lesson}&inspect`);
    await p.waitForSelector("[data-ready=true] canvas");
    await click(".do-key");
    await request;
    await click(left);
    await p.waitForSelector(".soft-section");
    const received = p.waitForResponse("**/C4.mp3");
    unlock();
    await received;
    await p.waitForFunction(() => window.mix.contexts.some((c) => c.ready));
    await p.waitForTimeout(340);
    const starts = () =>
      p.evaluate(
        () => window.mix.events.filter((e) => e.type === "source").length,
      );
    assert.equal(await starts(), 0, "La préparation annulée ne doit pas jouer");
    const peaks = [];
    for (const id of [1, 2]) {
      await click(right);
      await p.waitForSelector("[data-ready=true] canvas");
      assert.equal(await starts(), id - 1);
      await p.evaluate((id) => window.mix.arm(id), id);
      await click(".do-pedal");
      await click(".do-key");
      await p.waitForFunction(
        () => window.pianoVisit.clock.state === "holding",
      );
      await p.waitForFunction(
        (id) => window.mix.samples.some((s) => s.id === id && s.peak > 0.001),
        id,
      );
      await p.waitForTimeout(180);
      peaks.push(
        await p.evaluate(
          (id) =>
            Math.max(
              ...window.mix.samples
                .filter((s) => s.id === id && s.peak)
                .map((s) => s.peak),
            ),
          id,
        ),
      );
      await click(left);
      await p.waitForSelector(".soft-section");
      await p.waitForTimeout(100);
      await p.evaluate(() => window.mix.arm(9));
      await click(".soft-foot");
      await p.locator("[data-workspace]").press("k");
      await p.waitForTimeout(220);
      assert.equal(await starts(), id);
      assert.equal(
        await p.evaluate(() => {
          const c = window.pianoVisit.clock;
          return c.live || c.sounding || c.muted || c.pedal || c.keyDown;
        }),
        false,
      );
      const blocks = await p.evaluate(() =>
        window.mix.samples
          .filter((e) => e.id === 9 && e.peak !== undefined)
          .map((s) => s.peak),
      );
      assert.ok(blocks.length > 10 && Math.max(...blocks) < 1e-6);
    }
    assert.ok(
      Math.abs(20 * Math.log10(peaks[1] / peaks[0])) < 0.5,
      JSON.stringify(peaks),
    );
    assert.deepEqual(
      files.filter((f) => f.endsWith(".mp3")),
      ["/audio/salamander/C4.mp3"],
    );
    assert.deepEqual(await p.evaluate(() => window.mix.faults), []);
    console.log(
      "Do4 annulé en préparation, deux attaques volontaires en forte, coupe silencieuse. Crêtes",
      peaks,
    );
  } finally {
    await p.close();
  }
}
let browser;
try {
  browser = await launch();
  for (const [w, h] of [
    [1366, 768],
    [1024, 768],
    [390, 844],
    [320, 650],
  ])
    await contacts(browser, w, h);
  await keyboard(browser);
  await sound(browser);
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser?.close();
}
