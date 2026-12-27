// Local build only. Inspect the page's audio graph, never a microphone or
// the system output. Nothing is recorded, exported or persisted.
import assert from "node:assert/strict";
import { launch } from "./browser.mjs";
import { meters } from "../grand-key/sound-probe.mjs";
import { preview } from "./serve.mjs";

const { origin, server } = await preview();
const errors = [];
const entry = `${origin}/?mode=comprendre&parcours=`;

function watchVoices() {
  const sources = new Set();
  const buffers = new Set();
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.context instanceof AudioContext && this.buffer?.duration > 1) {
      buffers.add(this.buffer);
      sources.add(this);
      this.addEventListener("ended", () => sources.delete(this), {
        once: true,
      });
    }
    return start.apply(this, args);
  };
  window.voices = () => ({ active: sources.size, buffers: buffers.size });
}

async function visit(browser, path, width, height, touch = false) {
  const page = await browser.newPage({
    locale: "fr-FR",
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(12000);
  const files = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      errors.push(url.origin);
      return route.abort();
    }
    if (url.pathname.endsWith(".mp3"))
      files.push(url.pathname.split("/").pop());
    return route.continue();
  });
  // Compare peaks across *all* output blocks. The default probe keeps one
  // block in three, so the maximum depends on the phase of the first frame.
  await page.addInitScript({ content: `(${meters})(true);(${watchVoices})()` });
  await page.goto(entry + path);
  const listen = page.locator(".listen");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (target) => (touch ? target.tap() : target.press("Enter"));
  const pick = async (id) => {
    await click(page.locator(".opener").first());
    await click(page.locator(`[data-lesson="${id}"]:visible`).first());
  };
  return { page, files, listen, click, button, pick };
}

async function quiet(p) {
  await p.waitForFunction(() => window.voices().active === 0);
  await p.waitForFunction(() => {
    const peaks = window.mix.samples.filter((x) => x.peak !== undefined);
    return peaks.length >= 8 && peaks.slice(-8).every((x) => x.peak < 0.0005);
  });
}
async function status(page) {
  return page.evaluate(() => ({
    ...window.voices(),
    contexts: window.mix.contexts.length,
    faults: window.mix.faults,
    attacks: window.mix.events
      .filter((e) => e.type === "source")
      .map((e) => e.rate),
  }));
}
async function unheard(p) {
  assert.deepEqual(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((r) => /do4-runtime|\.mp3/.test(r.name))
        .map((r) => r.name),
    ),
    [],
  );
  assert.equal((await status(p)).contexts, 0);
}
async function signal(p, id) {
  await p.waitForFunction(
    (n) => window.mix.samples.some((s) => s.id === n && s.peak > 0.0005),
    id,
  );
  const rate = await p.evaluate(
    () => window.mix.events.filter((e) => e.type === "source").at(-1).rate,
  );
  assert.equal(rate, 1);
}
const arm = (p, id) => p.evaluate((n) => window.mix.arm(n), id);

async function registers(browser) {
  const {
    page: p,
    files,
    listen,
    click,
    button,
    pick,
  } = await visit(browser, "registres&note=A0", 1280, 800);
  const rows = p.locator(".register-row");
  await listen.waitFor();
  assert.equal(await listen.count(), 1);
  assert.equal(await listen.getAttribute("aria-label"), "Écouter Do3");
  assert.match(
    await p.locator("#recording").textContent(),
    /Yamaha C5.*Salamander.*Holm/s,
  );
  for (const i of [0, 2]) {
    assert.equal(
      await rows.nth(i).locator(".unrecorded").textContent(),
      "Visuel seul",
    );
    assert.equal(await rows.nth(i).locator(".listen").count(), 0);
    await click(rows.nth(i).locator(".row"));
  }
  await click(button("Macro"));
  await click(button("Loupe"));
  assert.equal(await listen.isVisible(), false);
  await click(p.locator(".keyboard button").nth(1));
  assert.equal(await listen.isVisible(), true);
  await click(button("Longueurs"));
  await click(button("Arrêt sur image"));
  assert.match(await p.locator(".ratio").textContent(), /32 cycles/);
  await p.locator(".time input").press("ArrowRight");
  await click(p.locator(".keyboard button").first());
  await listen.hover();
  await unheard(p);

  await arm(p, 1);
  await click(listen);
  await signal(p, 1);
  assert.equal(
    await rows.nth(1).locator(".row").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await p.locator(".keyboard button").nth(1).getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(files, ["C3.mp3"]);
  await p.keyboard.press("Escape");
  await quiet(p);

  const peak = async (id) => {
    await arm(p, id);
    await click(listen);
    await signal(p, id);
    await p.waitForTimeout(330);
    await click(listen);
    await quiet(p);
    return p.evaluate(
      (n) =>
        Math.max(
          ...window.mix.samples
            .filter((s) => s.id === n && s.peak !== undefined)
            .map((s) => s.peak),
        ),
      id,
    );
  };
  const before = await peak(2);
  await click(p.locator(".mast [aria-label='Couper le son']"));
  await click(p.locator(".mast [aria-label='Activer le son']"));
  const after = await peak(3);
  assert.ok(
    Math.abs(20 * Math.log10(before / after)) < 0.1,
    [before, after].join(", "),
  );
  assert.deepEqual(files, ["C3.mp3"]);
  console.log(
    "Do3 · vitesse 1, crêtes avant/après réactivation",
    before,
    after,
  );

  await click(button("Macro"));
  await click(button("Loupe"));
  await arm(p, 20);
  await click(listen);
  await signal(p, 20);
  await click(p.locator(".keyboard button").first());
  await quiet(p);
  assert.equal(await listen.isVisible(), false);
  assert.match(
    await p.locator("#recording").textContent(),
    /La0.*pas de prise/s,
  );
  await click(button("Longueurs"));

  const exits = [
    () => click(rows.last().locator(".row")),
    () => click(p.locator(".keyboard button").first()),
    () => p.evaluate(() => window.dispatchEvent(new Event("blur"))),
    () => p.evaluate(() => window.dispatchEvent(new Event("pagehide"))),
    () =>
      p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))),
    () => click(button("Réinitialiser la vue")),
    () => click(button("Macro")),
    () => click(button("Longueurs")),
    () => click(button("Couper le son")),
    () => click(button("Menu et aide")),
    () => click(button("Corde idéale")),
    () => click(button("Piano")),
    () => click(p.locator(".anatomyLink")),
  ];
  for (const [i, exit] of exits.entries()) {
    await arm(p, i + 4);
    await click(listen);
    await signal(p, i + 4);
    await exit();
    await quiet(p);
    if (await p.locator("dialog[open]").count())
      await p.keyboard.press("Escape");
    if (await p.locator(".mast [aria-label='Activer le son']").count())
      await click(p.locator(".mast [aria-label='Activer le son']"));
    if (await p.locator(".return-registers").isVisible()) {
      await click(p.locator(".return-registers"));
      await listen.waitFor();
      assert.equal(
        await rows.nth(1).locator(".row").getAttribute("aria-pressed"),
        "true",
      );
    }
    if (!(await listen.isVisible())) await click(button("Longueurs"));
    await button("Écouter Do3").waitFor();
  }
  await arm(p, 30);
  await click(listen);
  await signal(p, 30);
  await pick("pedale");
  await quiet(p);
  assert.deepEqual(files, ["C3.mp3"]);
  await arm(p, 31);
  await click(p.locator(".do-key"));
  await signal(p, 31);
  await pick("registres");
  await quiet(p);
  assert.deepEqual(files, ["C3.mp3", "C4.mp3"]);
  console.log("Do3 puis Do4, arrêts et retour aux registres vérifiés");

  // Reuse a warm page. Each click creates exactly one short-lived voice.
  const baseline = (await status(p)).attacks.length;
  for (let i = 0; i < 30; i++) {
    await click(listen);
    await button("Arrêter Do3").waitFor();
    await click(listen);
  }
  await quiet(p);
  assert.deepEqual(await status(p), {
    active: 0,
    buffers: 2,
    contexts: 1,
    faults: [],
    attacks: Array(baseline + 30).fill(1),
  });
  assert.deepEqual(files, ["C3.mp3", "C4.mp3"]);
  console.log("30 cycles · 1 sortie, 2 tampons distincts, 0 voix active");
  await p.close();
}

async function mobile(browser) {
  const {
    page: p,
    files,
    listen,
    click,
    button,
  } = await visit(browser, "registres&note=C3&son=0", 390, 844, true);
  await click(listen);
  assert.equal(await listen.getAttribute("aria-label"), "Écouter Do3");
  await unheard(p);
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [320, 650],
  ]) {
    await p.setViewportSize({ width, height });
    for (const view of ["Macro", "Longueurs"]) {
      await click(button(view));
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      assert.equal(
        await listen.evaluate((e) => {
          const { left, right, top, bottom } = e.getBoundingClientRect();
          return [".label", ".value"].every((selector) => {
            const r = e.parentElement
              .querySelector(selector)
              .getBoundingClientRect();
            return (
              right <= r.left ||
              left >= r.right ||
              top >= r.bottom ||
              bottom <= r.top
            );
          });
        }),
        true,
        `${view} · ${width}`,
      );
    }
    await arm(p, width);
    await click(listen);
    await signal(p, width);
    if (width === 320) {
      await button("Écouter Do3").waitFor();
    } else await click(listen);
    await quiet(p);
  }
  assert.deepEqual(files, ["C3.mp3"]);
  assert.deepEqual((await status(p)).attacks, [1, 1, 1]);
  const duration = await p.evaluate(() => {
    const events = window.mix.events.filter((e) => e.id === 320);
    return (
      events.find((e) => e.type === "stop").when -
      events.find((e) => e.type === "source").when
    );
  });
  assert.ok(duration > 3.9 && duration < 4.5, String(duration));
  console.log(
    "Tactile · 390, 1024 et 320 px, fin automatique",
    duration.toFixed(2),
    "s",
  );
  // Match the existing text-only zoom probe. The labels must remain clear
  // of the separate listening target, including on the smallest viewport.
  await p.evaluate(() => {
    const text = [...document.querySelectorAll("body *")].filter(
      (el) =>
        el instanceof HTMLElement &&
        [...el.childNodes].some(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        ),
    );
    const sizes = text.map((el) => parseFloat(getComputedStyle(el).fontSize));
    text.forEach((el, i) => {
      el.style.fontSize = `${2 * sizes[i]}px`;
    });
  });
  await p.locator('[data-large-text="true"]').first().waitFor();
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  assert.equal(
    await listen.evaluate((e) => {
      const area = e.getBoundingClientRect();
      const label = e.parentElement
        .querySelector(".label")
        .getBoundingClientRect();
      const ticks = [...document.querySelectorAll(".axis span")]
        .filter((el) => el.textContent && el.getClientRects().length)
        .map((el) => el.getBoundingClientRect());
      return (
        area.top > label.bottom &&
        ticks.length >= 3 &&
        ticks.every(
          (rect, i) =>
            (!i || ticks[i - 1].right <= rect.left) && rect.bottom < label.top,
        )
      );
    }),
    true,
  );
  await p.close();
}

async function failures(browser) {
  const {
    page: p,
    files,
    listen,
    click,
    button,
    pick,
  } = await visit(browser, "pedale&diagramme=1", 1024, 768);
  await arm(p, 1);
  await click(p.locator(".do-key"));
  await signal(p, 1);
  await pick("registres");
  await quiet(p);
  assert.deepEqual(files, ["C4.mp3"]);
  await p.route("**/C3.mp3", (r) => r.fulfill({ status: 503, body: "" }), {
    times: 1,
  });
  await click(listen);
  await button("Réessayer Do3").waitFor();
  assert.match(await p.locator("#recording").textContent(), /indisponible/);
  assert.deepEqual((await status(p)).attacks, [1]);

  const loading = Promise.withResolvers();
  await p.route(
    "**/C3.mp3",
    async (r) => {
      await loading.promise;
      await r.fallback();
    },
    { times: 1 },
  );
  const request = p.waitForRequest("**/C3.mp3");
  await click(listen);
  await request;
  await click(button("Annuler Do3"));
  await click(listen);
  await button("Annuler Do3").waitFor();
  await pick("pedale");
  await arm(p, 2);
  await click(p.locator(".do-key"));
  await signal(p, 2);
  const loaded = p.waitForResponse("**/C3.mp3");
  loading.resolve();
  await loaded;
  await p.waitForTimeout(300);
  await pick("registres");
  await quiet(p);
  assert.deepEqual((await status(p)).attacks, [1, 1]);
  await arm(p, 3);
  await click(listen);
  await signal(p, 3);
  await click(listen);
  await quiet(p);
  assert.deepEqual(files, ["C4.mp3", "C3.mp3"]);
  assert.deepEqual(await status(p), {
    active: 0,
    buffers: 2,
    contexts: 1,
    attacks: [1, 1, 1],
    faults: [],
  });
  console.log(
    "Sans WebGL · Do4 puis Do3, panne 503, reprise et annulation pendant le chargement",
  );
  await p.close();
}

async function gesture(browser) {
  const {
    page: p,
    files,
    click,
    button,
    pick,
  } = await visit(browser, "pedale&diagramme=1", 1024, 768);
  const pedal = p.locator(".do-pedal");
  await click(pedal);
  await click(pedal);
  await unheard(p);
  const attacks = [];
  for (const id of [1, 2, 3]) {
    if (id === 2) {
      await click(button("Couper le son"));
      await click(button("Activer le son"));
    }
    await arm(p, id);
    await click(p.locator(".choices-ab button").nth(id === 3 ? 1 : 0));
    await signal(p, id);
    await p.waitForTimeout(1400);
    const trace = await p.evaluate((n) => {
      const source = window.mix.events.find(
        (e) => e.id === n && e.type === "source",
      );
      const samples = window.mix.samples.filter(
        (s) => s.id === n && s.peak !== undefined,
      );
      const peak = (from, to) =>
        Math.max(
          ...samples
            .filter(
              (s) => s.time - source.when >= from && s.time - source.when < to,
            )
            .map((s) => s.peak),
        );
      return { peak: peak(0.05, 0.39), tail: peak(1.05, 1.3) };
    }, id);
    attacks.push(trace);
    await quiet(p);
  }
  assert.ok(attacks.every((a) => a.peak > 0 && a.tail >= 0));
  assert.ok(Math.abs(20 * Math.log10(attacks[1].peak / attacks[0].peak)) < 0.1);
  assert.ok(attacks[2].tail > attacks[1].tail * 2);
  assert.deepEqual(files, ["C4.mp3"]);
  assert.deepEqual((await status(p)).attacks, [1, 1, 1]);
  console.log(
    "Do4 · sans pédale, après réactivation, puis avec pédale",
    attacks,
  );
  for (const [id, course] of [
    [4, "geste"],
    [5, "apres"],
  ]) {
    await pick(course);
    await arm(p, id);
    const play = p.locator(".player .play");
    // A transfer with the hammer already past impact resumes silently.
    // Ask for a new strike via the hold control in Après la frappe.
    if (course === "apres") {
      if ((await play.textContent()) === "Reprendre") {
        await click(play);
        await p.waitForTimeout(175);
        assert.equal((await status(p)).attacks.length, 4);
        await click(play);
      }
      await click(p.locator(".player .hold"));
    } else await click(play);
    await signal(p, id);
    await pick("registres");
    await quiet(p);
  }
  assert.deepEqual(files, ["C4.mp3"]);
  assert.deepEqual((await status(p)).attacks, [1, 1, 1, 1, 1]);
  console.log("Le geste et Après la frappe · Do4 seul, arrêt en sortie");
  await p.close();
}

let browser;
try {
  browser = await launch();
  await registers(browser);
  await mobile(browser);
  await failures(browser);
  await gesture(browser);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
}
