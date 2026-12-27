// Use the local build and its Do4 only. Observe the page mix in memory.
// No external requests, microphone input, screenshots or sound recordings.
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import { launch, pageFor } from "./browser.mjs";
import { preview } from "./serve.mjs";

const { origin, server } = await preview();
const table = `${origin}/?mode=comprendre&parcours=apres&etape=table`;
const errors = [];
async function setup(browser, width, height, reduced = true) {
  const touch = width <= 1024;
  const p = await pageFor(
    browser,
    { width, height, touch },
    errors,
    {
      reducedMotion: reduced ? "reduce" : "no-preference",
      serviceWorkers: "block",
    },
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

async function checkLayout(p) {
  const issues = await p.evaluate(() => {
    const problems = [];
    if (document.documentElement.scrollWidth > innerWidth)
      problems.push("overflow");
    const controls = [
      ...document.querySelectorAll(".radiation :is(button,input)"),
    ];
    for (const [i, el] of controls.entries()) {
      const r = el.getBoundingClientRect();
      if (
        r.left < 0 ||
        r.right > innerWidth + 0.5 ||
        r.height < 36 ||
        el.scrollWidth > el.clientWidth + 1
      )
        problems.push(el.textContent || el.type);
      for (const other of controls.slice(i + 1)) {
        const s = other.getBoundingClientRect();
        if (
          Math.min(r.right, s.right) > Math.max(r.left, s.left) + 1 &&
          Math.min(r.bottom, s.bottom) > Math.max(r.top, s.top) + 1
        )
          problems.push([el.textContent, other.textContent]);
      }
    }
    return problems;
  });
  assert.deepEqual(issues, []);
}
async function diagram(browser, width, height) {
  const { p, click, files } = await setup(browser, width, height);
  try {
    await p.goto(table);
    const plate = p.locator(".rad-plate");
    await plate.waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("canvas").count(), 0);
    const controls = p.locator(".rad-cycle");
    const slider = controls.locator("input");
    const tilt = () =>
      p
        .locator("[data-bearing]")
        .evaluate((e) => e.transform.baseVal.getItem(0).matrix.f);
    assert.equal(await tilt(), 0);
    await checkLayout(p);
    for (const site of ["cordes", "chevalet", "table", "air"]) {
      await click(`[data-site=${site}]`);
      assert.equal(
        await p
          .locator("[data-site][aria-pressed=true]")
          .getAttribute("data-site"),
        site,
      );
      assert.equal(await tilt(), 0);
    }
    await click(".rad-cycle button");
    await p.waitForURL(/phase=tenue/);
    const bottom = await tilt();
    assert.ok(bottom > 0);
    await click(".rad-cycle button");
    const quarter = Number(await slider.inputValue());
    assert.equal(quarter, 25);
    await p.waitForTimeout(100);
    assert.equal(Number(await slider.inputValue()), quarter);
    await click(".rad-cycle button");
    assert.equal(await tilt(), -bottom);
    await slider.press("ArrowRight");
    assert.equal(await slider.inputValue(), "51");
    await click("[data-site=chevalet]");
    assert.equal(await slider.inputValue(), "51");
    await click("[data-published]");
    await p.waitForURL(/mesure=micros/);
    await checkLayout(p);
    assert.match(await p.locator(".rad-study dl").textContent(), /0 à 1 dB/);
    assert.equal(
      await p.locator(".hold,.play,.phase-drawer,.rad-plate").count(),
      0,
    );
    await click("[data-compare=frappes]");
    await p.waitForURL(/mesure=frappes/);
    assert.match(await p.locator(".rad-study dl").textContent(), /16 dB/);
    await checkLayout(p);
    const main = p.locator("[data-workspace]");
    const link = p.url();
    await main.press("k");
    await main.press("PageDown");
    await main.press("Space");
    assert.equal(p.url(), link);
    await click(".path-guide .link");
    const sheet = p.locator("dialog[open]");
    await sheet.waitFor();
    assert.equal(
      await sheet
        .locator('a[href="https://doi.org/10.1121/1.4800047"]')
        .count(),
      1,
    );
    assert.match(await sheet.textContent(), /DC7M4Pro/);
    await p.keyboard.press("Escape");
    assert.ok(
      await p
        .locator(".path-guide .link")
        .evaluate((el) => el === document.activeElement),
    );
    await p.goto(`${origin}/?mode=comprendre`);
    await p.locator("[data-compare=frappes][aria-pressed=true]").waitFor();
    assert.ok(p.url().includes("phase=tenue"));
    await main.press("Escape");
    await plate.waitFor();
    await p.waitForFunction(() =>
      document.activeElement.matches("[data-schematic]"),
    );
    assert.equal(
      await p.locator("[data-site=chevalet]").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(await tilt(), bottom);
    await p.goto(link);
    await p.locator("[data-compare=frappes][aria-pressed=true]").waitFor();
    assert.equal(
      files.some((x) => /PianoScene|three-module|do4-runtime|\.mp3$/.test(x)),
      false,
    );
    assert.equal(await p.evaluate(() => window.mix.contexts.length), 0);
    console.log(
      width,
      height,
      "4 repères · mouvement réduit · 2 figures · focus · reprise · 0 audio et 0 WebGL",
    );
  } finally {
    await p.close();
  }
}

async function cycle(browser) {
  const { p, click, files } = await setup(browser, 1366, 768, false);
  try {
    await p.goto(`${table}&inspect`);
    const bar = p.locator(".rad-cycle input");
    await bar.waitFor();
    const phase = () => p.evaluate(() => window.pianoVisit.clock.p);
    const box = await p.locator(".rad-window").boundingBox();
    const drag = async (f) => {
      const x = box.x + box.width * 0.12,
        y = box.y + box.height * 0.52;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + box.width * f, y, { steps: 6 });
      await p.mouse.up();
    };
    await drag(0.73);
    assert.ok((await phase()) > 0.6);
    await click(".rad-cycle button");
    await p.waitForFunction(
      () => Number(document.querySelector(".rad-cycle input").value) > 10,
    );
    await click(".rad-cycle button");
    const turn = await bar.inputValue();
    await p.waitForTimeout(160);
    assert.equal(await bar.inputValue(), turn);
    await click(".rad-cycle button");
    await p.waitForFunction(() =>
      document
        .querySelector(".rad-cycle button")
        .textContent.includes("Voir vibrer"),
    );
    assert.equal(await bar.inputValue(), turn);
    await click(".rad-cycle button");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(() =>
      document
        .querySelector(".rad-cycle button")
        .textContent.includes("Pose suivante"),
    );
    await click("[data-published]");
    await click("[data-schematic]");
    await click(".path-guide .link");
    await p.waitForFunction(
      () => window.pianoVisit.api.read?.()?.frameOpacity < 0.15,
    );
    const view = await p.evaluate(() => window.pianoVisit.api.read());
    assert.ok(view.groups.some((id) => id.includes("soundboard")));
    assert.equal(await p.locator(".reference button:visible").count(), 2);
    await click(".path-guide .link");
    await p.locator(".rad-window").waitFor();
    await drag(-0.11);
    assert.ok((await phase()) < 0.65);
    assert.equal(
      files.some((x) => /\.mp3$|do4-runtime/.test(x)),
      false,
    );
    console.log(
      "Glissement · figer · deux cycles finis · passage en mouvement réduit · aller-retour 3D OK",
    );
  } finally {
    await p.close();
  }
}
async function sound(browser) {
  const { p, click, files } = await setup(browser, 1366, 768);
  let deliver;
  const gate = new Promise((resolve) => {
    deliver = resolve;
  });
  try {
    await p.route("**/C4.mp3", async (r) => {
      await gate;
      await r.fallback();
    });
    const waiting = p.waitForRequest("**/C4.mp3");
    await p.goto(`${table}&inspect&vitesse=reel`);
    await p.waitForSelector(".rad-plate");
    await click(".hold");
    await waiting;
    await click("[data-published]");
    const fetched = p.waitForResponse("**/C4.mp3");
    deliver();
    await fetched;
    const starts = () =>
      p.evaluate(
        () => window.mix.events.filter((e) => e.type === "source").length,
      );
    await p.waitForFunction(() => window.mix.contexts.some((c) => c.ready));
    await p.waitForTimeout(330);
    assert.equal(await starts(), 0);
    await click("[data-schematic]");
    await p.evaluate(() => window.mix.arm(1));
    await click(".hold");
    await p.waitForFunction(
      () =>
        window.pianoVisit.clock.state === "holding" &&
        window.mix.samples.some((s) => s.id === 1 && s.peak > 0.001),
    );
    for (const site of ["cordes", "chevalet", "table", "air"])
      await click(`[data-site=${site}]`);
    await click(".rad-cycle button");
    await p.locator(".rad-cycle input").press("End");
    assert.equal(await starts(), 1);
    assert.equal(await p.evaluate(() => window.pianoVisit.clock.manual), true);
    await click("[data-published]");
    await p.waitForTimeout(110);
    await p.evaluate(() => window.mix.arm(2));
    await click("[data-compare=frappes]");
    await p.locator("[data-workspace]").press("k");
    await p.waitForTimeout(225);
    const blocks = await p.evaluate(() =>
      window.mix.samples
        .filter((s) => s.id === 2 && s.peak !== undefined)
        .map((s) => s.peak),
    );
    assert.ok(blocks.length > 10 && Math.max(...blocks) < 1e-6);
    await click("[data-schematic]");
    assert.equal(await starts(), 1);
    assert.equal(await p.evaluate(() => window.pianoVisit.clock.p), 0.65);
    await p.evaluate(() => window.mix.arm(3));
    await click(".hold");
    await p.waitForFunction(
      () =>
        window.pianoVisit.clock.manual &&
        window.mix.samples.some((s) => s.id === 3 && s.peak > 0.001),
    );
    // Loading the 3D scene from a cold link must take over the same clock.
    await p.waitForFunction(() => window.pianoVisit.clock.state === "holding");
    await click(".path-guide .link");
    await p.waitForFunction(
      () => window.pianoVisit.api.read?.()?.frameOpacity < 0.15,
    );
    assert.equal(
      await p.evaluate(() => window.pianoVisit.clock.state),
      "holding",
    );
    await click(".path-guide .link");
    await p.locator(".rad-window").waitFor();
    assert.equal(
      await p.evaluate(() => window.pianoVisit.clock.state),
      "holding",
    );
    await click(".hold");
    await p.waitForFunction(
      () =>
        window.pianoVisit.clock.p === 1 && !window.pianoVisit.clock.sounding,
    );
    assert.equal(await starts(), 2);
    assert.deepEqual(
      files.filter((x) => x.endsWith(".mp3")),
      ["/audio/salamander/C4.mp3"],
    );
    assert.deepEqual(await p.evaluate(() => window.mix.faults), []);
    console.log(
      "Do4 différé annulé · 2 attaques volontaires · 1 seul MP3 · mesure silencieuse",
      blocks.length,
      "blocs, crête",
      Math.max(...blocks),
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
    await diagram(browser, w, h);
  await cycle(browser);
  await sound(browser);
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser?.close();
}
