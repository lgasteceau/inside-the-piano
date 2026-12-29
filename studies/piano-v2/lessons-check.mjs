// Run after build:v2. No external traffic or written captures.
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import { launch, pageFor } from "./browser.mjs";
import { preview } from "./serve.mjs";

const { origin, server } = await preview();
const errors = [];
const entry = origin + "/?mode=comprendre&";
const ids = ["geste", "apres", "pedale", "registres", "repetition"];
const opener = ".heading .opener";
let browser;
async function setup(width, height) {
  const page = await pageFor(
    browser,
    { width, height, touch: width <= 1024 },
    errors,
    { reducedMotion: "reduce", serviceWorkers: "block" },
    origin + "/",
  );
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(meters, true);
  return page;
}
const focused = (p, selector) =>
  p.waitForFunction((s) => document.activeElement?.matches(s), selector);
const frames = (p) =>
  p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
const attacks = (p) =>
  p.evaluate(() =>
    window.mix.events.filter((e) => e.type === "source").map((e) => e.rate),
  );

async function touch() {
  const p = await setup(320, 650);
  await p.goto(entry + "visite=premiere&diagramme=1&son=0");
  const tap = (s) => p.locator(s).tap();
  await p.locator("[data-gallery] [data-lesson]").first().waitFor();
  const names = await p
    .locator("[data-gallery] [data-lesson] strong")
    .allTextContents();
  assert.equal(names.length, ids.length);
  const check = async (id) => {
    await focused(p, opener + '[data-course="' + id + '"]');
    await frames(p);
    const title = p.locator("main .heading h1");
    assert.equal(await title.count(), 1);
    assert.ok((await title.textContent()).endsWith("?"));
    assert.equal(
      await p.locator(opener + " strong").textContent(),
      names[ids.indexOf(id)],
    );
    assert.ok(await p.locator(opener + " .number").isVisible(), id);
    assert.equal(await p.evaluate(() => scrollY), 0, id);
    const rect = await title.boundingBox();
    assert.ok(rect && rect.y > 0 && rect.y + rect.height < 260, id);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      320,
      id,
    );
  };
  const pick = async (id) => {
    await tap(opener);
    await tap('.flyout [data-lesson="' + id + '"]');
    await check(id);
  };
  await tap("[data-lesson=geste]");
  await check("geste");
  const hold = p.locator(".player .hold");
  await hold.tap();
  await frames(p);
  assert.equal(await hold.getAttribute("aria-pressed"), "false");
  await pick("apres");
  await tap("[data-stop=etouffoir]");
  await tap(".sound-note .question");
  await focused(p, "[data-pedal=forte]");
  assert.equal(await p.evaluate(() => scrollY), 0);
  await tap(".do-pedal");
  await tap(".back-to-damper");
  await focused(p, ".sound-note .question");
  assert.equal(
    await p.locator("[data-stop=etouffoir]").getAttribute("aria-pressed"),
    "true",
  );
  await pick("pedale");
  assert.equal(
    await p.locator(".do-pedal").getAttribute("aria-pressed"),
    "false",
  );
  await tap('[aria-label="Sans pédale"]');
  await p.waitForFunction(() =>
    document
      .querySelector(".pedal-caption p")
      ?.textContent.includes("doigt se relève"),
  );
  for (const id of ["soft", "sostenuto"]) {
    await tap('[data-pedal="' + id + '"]');
    await focused(p, '[data-pedal="' + id + '"]');
    assert.equal(await p.locator(".silent span").textContent(), "Sans son");
    assert.ok(await p.locator(".silent span").isVisible());
    const [a, b] = await Promise.all([
      p.locator(opener).boundingBox(),
      p.locator(".pedal-choice").boundingBox(),
    ]);
    assert.ok(Math.abs(a.y - b.y) < 6 && a.x + a.width <= b.x);
  }
  await tap('[data-midi="60"]');
  await pick("registres");
  await pick("repetition");
  await p.locator(".paper-cases").waitFor();
  await pick("pedale");
  assert.equal(
    await p.locator('[data-midi="60"]').getAttribute("aria-pressed"),
    "true",
  );
  await tap(".catalogue-link");
  await tap("dialog [data-lesson=geste]");
  await check("geste");
  assert.deepEqual(await attacks(p), []);
  assert.deepEqual(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => /do4-runtime|\.mp3|three-module/.test(e.name))
        .map((e) => e.name),
    ),
    [],
  );
  console.log(
    "320 × 650 · cinq entrées, pédales, retour, galerie, schémas sans moteur ni MP3",
  );
  await p.close();
}

async function keys() {
  const p = await setup(1366, 768);
  await p.goto(entry + "parcours=apres&vitesse=reel&diagramme=1&inspect");
  const hold = p.locator(".player .hold");
  await hold.press("Enter");
  await p.waitForFunction(
    () =>
      window.pianoVisit?.clock.state === "holding" &&
      window.mix.events.some((e) => e.type === "source"),
  );
  await hold.press("k");
  await p.locator("[data-stop=etouffoir]").press("Enter");
  await frames(p);
  assert.deepEqual(
    await p.evaluate(() => {
      const c = window.pianoVisit.clock;
      return [c.state, c.manual];
    }),
    ["holding", true],
  );
  const phase = await p.evaluate(() => window.pianoVisit.clock.p);
  await p.locator(".sound-note .question").press("Enter");
  await focused(p, "[data-pedal=forte]");
  await p.locator(".do-pedal").press("Space");
  await p.locator(".back-to-damper").press("Enter");
  await focused(p, ".sound-note .question");
  assert.deepEqual(
    await p.evaluate(() => {
      const c = window.pianoVisit.clock;
      return [c.p, c.pedal, c.live, c.sounding];
    }),
    [phase, false, false, false],
  );
  assert.deepEqual(await attacks(p), [1]);
  assert.match(await p.locator(".route-state").textContent(), /Vue fixe/);
  await p.locator(opener).press("Enter");
  await p.keyboard.press("Home");
  await p.keyboard.press("Enter");
  await focused(p, opener + "[data-course=geste]");
  await p.locator('button[aria-label="Couper le son"]').press("Enter");
  await hold.focus();
  await p.keyboard.down("Space");
  await p.waitForFunction(() => window.pianoVisit.clock.state === "holding");
  await p.keyboard.up("Space");
  await p.waitForFunction(() => !window.pianoVisit.clock.live);
  // A virtual button activation does not issue pointer or keyboard events.
  await hold.evaluate((b) => b.click());
  await p.waitForFunction(() => window.pianoVisit.clock.manual);
  await hold.evaluate((b) => b.click());
  await p.waitForFunction(() => !window.pianoVisit.clock.live);
  assert.deepEqual(await attacks(p), [1]);
  console.log(
    "1366 × 768 · Do4, K pendant la tenue, détour, retour figé, Espace et deux activations virtuelles · une attaque",
  );
  await p.close();
}

async function materials(width, height) {
  const p = await setup(width, height);
  await p.goto(entry + "parcours=repetition&son=0&etude=feutres");
  await p.locator("#go").waitFor();
  await frames(p);
  const initial = await p.locator("#go").boundingBox();
  assert.ok(
    initial && initial.y + initial.height <= height,
    JSON.stringify(initial),
  );
  const toggle = p.locator(".finish-toggle");
  assert.ok(!(await p.locator(".mast .rendering").isVisible()));
  if (width === 320) await toggle.tap();
  else await toggle.press("Enter");
  for (const c of ["A", "B", "C"]) {
    const button = p
      .locator(".finish-menu")
      .getByRole("button", { name: c + " ·" });
    if (width === 320) await button.tap();
    else {
      await p.keyboard.press("Tab");
      assert.ok(await button.evaluate((b) => document.activeElement === b));
      await p.keyboard.press("Enter");
    }
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.ok(
      await button.evaluate((b) => {
        const r = b.getBoundingClientRect();
        return b.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
    );
  }
  await p.keyboard.press("Escape");
  await focused(p, ".finish-toggle");
  assert.ok(!(await p.locator(".mast .rendering").isVisible()));
  assert.deepEqual(await p.locator("#go").boundingBox(), initial);
  assert.deepEqual(await attacks(p), []);
  console.log(
    width +
      " × " +
      height +
      " · bascule A/B/C et Échap, commande fixe, bas à " +
      Math.round(initial.y + initial.height) +
      " px",
  );
  await p.close();
}

try {
  browser = await launch();
  await touch();
  await keys();
  await materials(320, 650);
  await materials(1024, 768);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
}
