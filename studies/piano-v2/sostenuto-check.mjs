// Run after build:v2. Isolated profiles and loopback only. No captures.
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import { launch, pageFor } from "./browser.mjs";
import { preview } from "./serve.mjs";

const { origin, server } = await preview();
const errors = [];
const lesson = `${origin}/?mode=comprendre&parcours=pedale`;
const centre = `${lesson}&cote=centre`;
const middle = '[data-pedal="sostenuto"]';
const right = '[data-pedal="forte"]';
const notes = [60, 64, 67, 96];
const key = (n) => `[data-midi="${n}"]`;

async function setup(browser, width, height) {
  const touch = width <= 1024;
  const p = await pageFor(
    browser,
    { width, height, touch },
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
  const click = (selector) =>
    touch ? p.locator(selector).tap() : p.locator(selector).press("Enter");
  return { p, click, files };
}

async function observe(p) {
  return p.evaluate(() => {
    const all = (selector) => [...document.querySelectorAll(selector)];
    const states = all(".sos-note");
    const keys = states.map((e) => e.getAttribute("aria-pressed"));
    // Read the actual transforms in the coordinate system of each wire.
    const lifts = states.map((el) => {
      const head = el.querySelector(".sos-block");
      if (!head) return null;
      const inverse = el.querySelector("svg").getScreenCTM().inverse();
      const y = inverse.multiply(head.getScreenCTM()).f;
      // The inverse of a scaled viewport can produce a negative zero at rest.
      return Math.abs(y) < 0.001 ? 0 : Math.round(y);
    });
    const mini = all("[data-forte]").map(
      (el) => el.querySelector("svg g")?.getAttribute("transform") ?? "",
    );
    const visible = all(
      ".pedal-choice button,.sos-actions button,.sos-note",
    ).map((e) => e.getBoundingClientRect());
    const bad = visible.some(
      (a, i) =>
        a.height < 38 ||
        a.width < 40 ||
        a.x < 0 ||
        a.right > innerWidth + 1 ||
        visible
          .slice(i + 1)
          .some(
            (b) =>
              Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1,
          ),
    );
    return {
      keys,
      lifts,
      mini,
      bad,
      states: states.map((el) => el.dataset.damper),
      captions: states.map((e) => e.querySelector(".sos-state").textContent),
      compare: all("[data-forte]").map((el) => el.dataset.forte),
      counts: all(".sos-scale span").map((el) => parseInt(el.textContent, 10)),
      animations: document.getAnimations().length,
      scroll: document.documentElement.scrollWidth,
      bottom:
        document.querySelector(".sos-comparison").getBoundingClientRect()
          .bottom + scrollY,
      label: document.querySelector(".sos-caught strong").textContent,
      foot: document.querySelector(".sos-foot").getAttribute("aria-pressed"),
    };
  });
}

// Independent expected observations, including the two orders and finger repeats.
async function poses(browser, width, height) {
  const { p, click, files } = await setup(browser, width, height);
  try {
    const response = await p.goto(centre);
    assert.equal(response.headers()["x-robots-tag"], "noindex, nofollow");
    await p.locator(".sos-foot").waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.match(await p.title(), /sostenuto/i);
    assert.equal(
      await p
        .locator("canvas,.do-key,.rendering,[aria-label='Activer le son']")
        .count(),
      0,
    );
    const check = async (fingers, caught) => {
      const state = await observe(p);
      const down = caught !== null;
      const expected = notes.map((k) =>
        k === 96
          ? "absent"
          : caught?.includes(k)
            ? "caught"
            : fingers.includes(k)
              ? "finger"
              : "rest",
      );
      const forte = notes.map((k, i) =>
        down && k !== 96 ? "collective" : expected[i],
      );
      assert.equal(state.bad, false);
      assert.equal(state.scroll, width);
      assert.equal(state.animations, 0);
      assert.deepEqual(
        state.keys,
        notes.map((k) => String(fingers.includes(k))),
      );
      assert.equal(state.foot, String(down));
      assert.deepEqual(state.states, expected);
      assert.deepEqual(state.compare, forte);
      assert.deepEqual(
        state.lifts,
        expected.map((t) => (t === "absent" ? null : t === "rest" ? 0 : -56)),
      );
      assert.deepEqual(
        state.mini,
        forte.map((t) =>
          t === "collective" || t === "finger" ? "translate(0 -20)" : "",
        ),
      );
      const n = expected.filter((x) => x === "finger" || x === "caught").length;
      assert.deepEqual(state.counts, [n, down ? 68 : n]);
      return state;
    };
    const first = await check([], null);
    assert.ok(
      first.bottom <= height + 1,
      `Comparaison à ${first.bottom} pour ${width} × ${height}`,
    );
    await click(".sos-foot");
    await click(key(60));
    await check([60], []);
    await click(key(60));
    await check([], []);
    await click(".sos-reset");
    await check([], null);
    await click(key(60));
    await click(key(64));
    await check([60, 64], null);
    await click(".sos-foot");
    await check([60, 64], [60, 64]);
    await click(".sos-release");
    await check([], [60, 64]);
    await click(key(67));
    await check([67], [60, 64]);
    await click(key(67));
    const later = await check([], [60, 64]);
    assert.equal(later.label, "Do4, Mi4");
    assert.equal(later.captions[2], "Reposé");
    await p.waitForURL(/revenus=G4/);
    const shared = p.url();
    await click(key(96));
    await check([96], [60, 64]);
    await click(key(60));
    await click(".sos-foot");
    await check([60, 96], null);
    await click(".sos-foot");
    await check([60, 96], [60]);
    await click(".sos-reset");
    await check([], null);
    await p.waitForURL(centre);
    await p.goto(`${origin}/?mode=comprendre`);
    await p.locator(".sos-foot").waitFor();
    await check([], null);
    await p.goto(shared);
    await p.locator(".sos-foot").waitFor();
    await check([], [60, 64]);
    await p.goto(`${origin}/?mode=comprendre`);
    await p.locator(".sos-foot").waitFor();
    await check([], [60, 64]);
    assert.equal(await p.evaluate(() => window.mix.contexts.length), 0);
    assert.ok(
      !files.some((f) =>
        /\.mp3$|do4-runtime|three-module|PianoScene|SoftPedal/.test(f),
      ),
    );
    console.log(
      width,
      height,
      "ordres, prises multiples, retour du feutre, aigu, liens, silence OK · comparaison à",
      Math.ceil(first.bottom),
      "px",
    );
  } finally {
    await p.close();
  }
}

async function keyboard(browser) {
  const { p, click, files } = await setup(browser, 1366, 768);
  try {
    await p.goto(`${origin}/?mode=anatomie&piece=lyre&diagramme=1`);
    const links = p.locator(".pedal-links button");
    await links.first().waitFor();
    assert.deepEqual(
      await links.evaluateAll((items) => items.map((el) => el.ariaLabel)),
      ["Pédale douce", "Pédale sostenuto", "Pédale forte"],
    );
    await p
      .getByRole("button", { name: "Pédale sostenuto", exact: true })
      .press("Enter");
    await p.waitForSelector(".sos-foot");
    const main = p.locator("[data-workspace]");
    const focused = (sel) =>
      p.waitForFunction((sel) => document.activeElement?.matches(sel), sel);
    await focused(middle);
    await p.keyboard.press("Tab");
    await focused(right);
    await p.keyboard.press("Tab");
    await focused(key(60));
    const repeated = async (k) => {
      await p.keyboard.down(k);
      await p.keyboard.down(k);
      await p.keyboard.up(k);
    };
    const arrows = () =>
      main.dispatchEvent("keydown", {
        code: "Numpad2",
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      });
    await repeated("Enter");
    await repeated("p");
    await arrows();
    await p.waitForURL(/retenues=C4/);
    assert.deepEqual((await observe(p)).label, "Do4");
    assert.deepEqual((await observe(p)).keys, [
      "true",
      "false",
      "false",
      "false",
    ]);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Space");
    for (const k of ["2", "p", "1", "2", "3", "3", "4", "4", "k", "PageDown"])
      await p.keyboard.press(k);
    await p.waitForURL(/revenus=G4/);
    const prior = p.url();
    assert.equal((await observe(p)).label, "Do4, Mi4");
    await click(".sos-context button");
    const sources = p.locator("dialog[open]");
    assert.match(await sources.textContent(), /Steinway/);
    assert.equal(await sources.locator('a[href$="#page=26"]').count(), 1);
    await p.keyboard.press("Escape");
    await focused(".sos-context button");
    await main.press("?");
    const option = p.locator("dialog[open] input[type=checkbox]");
    await option.press("Space");
    await p.keyboard.press("Escape");
    await focused("[data-workspace]");
    for (const k of ["1", "2", "p", "k", "n", "4", "?"]) await main.press(k);
    await arrows();
    assert.equal(p.url(), prior);
    assert.ok((await observe(p)).keys.every((value) => value === "false"));
    assert.equal(
      await p.locator(".sos-foot").getAttribute("aria-keyshortcuts"),
      null,
    );
    await main.press("Escape");
    assert.equal((await observe(p)).foot, "false");
    await p.locator(key(60)).press("Space");
    await click(".sos-foot");
    await click(".sos-release");
    await focused(".sos-release");
    await click(".shortcut-link");
    await option.press("Space");
    await p.keyboard.press("Escape");
    await main.press("o");
    await p.locator("[data-mode=observer]").waitFor();
    await main.press("c");
    await p.locator(".sos-foot").waitFor();
    assert.equal((await observe(p)).label, "Do4");
    await click('[data-pedal="soft"]');
    await p.locator(".soft-foot").waitFor();
    await click(middle);
    await focused(middle);
    assert.equal((await observe(p)).label, "Do4");
    await main.press("Escape");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await click(key(60));
    await p.waitForFunction(() =>
      document
        .getAnimations()
        .some((a) => a.effect.target.matches(".sos-block")),
    );
    await p.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    assert.equal((await observe(p)).animations, 0);
    assert.ok(
      !files.some((f) => /\.mp3$|do4-runtime|three-module|PianoScene/.test(f)),
    );
    console.log(
      "Anatomie, focus, clavier, désactivation, retour, mouvement fini OK",
    );
  } finally {
    await p.close();
  }
}

async function interruption(browser) {
  const { p, click, files } = await setup(browser, 1366, 768);
  let deliver;
  const gate = new Promise((done) => {
    deliver = done;
  });
  try {
    // Use the existing Do4 only while testing the other lesson.
    await p.route("**/C4.mp3", async (r) => {
      await gate;
      await r.fallback();
    });
    const pending = p.waitForRequest("**/C4.mp3");
    await p.goto(`${lesson}&inspect&plan=piano`);
    await p.waitForSelector("[data-ready=true] canvas");
    await click(".do-key");
    await pending;
    await click(middle);
    await p.waitForSelector(".sos-foot");
    const received = p.waitForResponse("**/C4.mp3");
    deliver();
    await received;
    await p.waitForFunction(() => window.mix.contexts.some((c) => c.ready));
    await p.waitForTimeout(330);
    const attacks = () =>
      p.evaluate(
        () => window.mix.events.filter((e) => e.type === "source").length,
      );
    assert.equal(await attacks(), 0);
    await click(right);
    await p.waitForSelector("[data-ready=true] canvas");
    assert.ok(
      await p.locator(right).evaluate((e) => e === document.activeElement),
    );
    await p.evaluate(() => window.mix.arm(1));
    await click(".do-key");
    await p.waitForFunction(
      () =>
        window.pianoVisit.clock.state === "holding" &&
        window.mix.samples.some((s) => s.id === 1 && s.peak > 0.001),
    );
    await click(".do-pedal");
    await click(middle);
    await p.locator(".sos-foot").waitFor();
    await p.waitForTimeout(120);
    await p.evaluate(() => window.mix.arm(2));
    await click(key(60));
    await click(".sos-foot");
    await click(".sos-release");
    await p.locator("[data-workspace]").press("k");
    await p.waitForTimeout(200);
    const peaks = await p.evaluate(() =>
      window.mix.samples
        .filter((s) => s.id === 2 && s.peak !== undefined)
        .map((s) => s.peak),
    );
    assert.ok(peaks.length > 10 && Math.max(...peaks) < 1e-6);
    await click(right);
    await p.waitForSelector("[data-ready=true] canvas");
    assert.equal(await attacks(), 1);
    assert.equal(
      await p.evaluate(() => {
        const v = window.pianoVisit;
        return (
          v.nav.panorama &&
          !v.clock.live &&
          !v.clock.pedal &&
          !v.clock.sounding &&
          !v.clock.keyDown
        );
      }),
      true,
    );
    assert.deepEqual(
      files.filter((f) => f.endsWith(".mp3")),
      ["/audio/salamander/C4.mp3"],
    );
    assert.deepEqual(await p.evaluate(() => window.mix.faults), []);
    console.log(
      "Do4 différé annulé, une attaque dans Forte, zéro dans Sostenuto ·",
      peaks.length,
      "blocs, crête",
      Math.max(...peaks),
    );
  } finally {
    deliver();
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
    await poses(browser, w, h);
  await keyboard(browser);
  await interruption(browser);
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser?.close();
}
