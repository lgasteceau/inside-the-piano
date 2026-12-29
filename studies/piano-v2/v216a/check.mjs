// Headless, same-origin interaction tests. No audio or score access.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { launch } from "../../grand/browser.mjs";
import { preview } from "./preview.mjs";

const { server, origin } = await preview();
let browser;
const errors = [];
const layouts = [];
const expected = ["programme", "scene", "table"];

async function inspect(lab, where) {
  const state = await lab.evaluate(async (el) => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const broken = [];
    for (const item of el.querySelectorAll(
      "#repertoire button, #repertoire select, #seek, #subnav button, #subnav select, #proof button",
    )) {
      const r = item.getBoundingClientRect();
      if (
        !r.width ||
        !r.height ||
        item.disabled ||
        item.closest(".numbers,[inert]")
      )
        continue;
      if (
        r.left < -1 ||
        r.right > innerWidth + 1 ||
        r.top < -1 ||
        r.bottom > innerHeight + 1 ||
        !item.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        )
      )
        broken.push([
          item.id || item.textContent,
          r.left,
          r.top,
          r.width,
          r.height,
        ]);
    }
    const label = el.querySelector(".work h1");
    return {
      broken,
      overflow: [
        document.documentElement.scrollWidth - innerWidth,
        document.documentElement.scrollHeight - innerHeight,
      ],
      label:
        label.offsetHeight > 0 && getComputedStyle(label).clipPath === "none",
      size: el.querySelector("canvas")?.clientHeight,
    };
  });
  layouts.push([where, state.size]);
  if (
    state.broken.length ||
    state.overflow.some((n) => n > 1) ||
    !state.label ||
    !state.size
  )
    errors.push([where, state]);
}

async function sample(phone) {
  const page = await browser.newPage({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1366, height: 880 },
    hasTouch: phone,
    isMobile: phone,
    locale: "fr-FR",
    reducedMotion: phone ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(15500);
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 200));
  });
  page.on("request", (r) => {
    if (
      ![`${origin}/`, "data:", "blob:"].some((prefix) =>
        r.url().startsWith(prefix),
      ) ||
      /audio\/|\.m4a|\.mid|\.csv|\.flac|\.mp3|\.wav|\/jouer\//.test(r.url())
    )
      errors.push(r.url().slice(0, 144));
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  await page.addInitScript(() => {
    window.contexts = 0;
    for (const key of ["AudioContext", "OfflineAudioContext"]) {
      const Native = window[key];
      if (Native)
        window[key] = class extends Native {
          constructor(...args) {
            super(...args);
            window.contexts++;
          }
        };
    }
  });
  await page.goto(`${origin}/?variant=programme`);
  const frame = page.frameLocator("iframe");
  const find = (s) => frame.locator(s);
  const el = (id) => find(`#${id}`);
  const hit = (locator) => (phone ? locator.tap() : locator.click());
  const tap = (id) => hit(el(id));
  const observe = async (name) => {
    if (await el("approach").isVisible())
      await el("approach").selectOption(name);
    else await tap(name);
    await find("body:not([data-moving])").waitFor();
  };
  await find("#stage canvas").waitFor();
  assert.equal(await find("#board button").count(), 88);
  assert.equal(await el("library").getAttribute("aria-pressed"), "true");
  assert.equal(await find("body").getAttribute("data-view"), "e");
  assert.equal(await el("measure").textContent(), "Levée");
  assert.equal(await find("body[data-running]").count(), 0);
  await inspect(el("lab"), `Ouverture ${phone}`);
  if (!phone) {
    await find("#stage canvas").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Home");
    assert.equal(await find("body").getAttribute("data-variant"), "programme");
  }
  await hit(find('[data-camera="c"]'));
  await find('body[data-view="c"]:not([data-moving])').waitFor();
  assert.equal(await el("seek").inputValue(), "0");
  await hit(find("[data-record]"));
  assert.match(await el("record").textContent(), /M25.C54P8/);
  await page.keyboard.press("Escape");
  await hit(page.locator('.mast [aria-label="Options et aide"]'));
  await find("#record[open]").waitFor();
  await hit(find("#record .primary"));
  await observe("analyse");
  await hit(find('[data-pose="tenue"]'));
  assert.match(await el("explain").textContent(), /reste enfoncée/);
  await hit(find('[data-pose="repos"]'));
  assert.match(await el("explain").textContent(), /repose sur les cordes/);
  await hit(find('[data-pose="frappe"]'));
  assert.equal(await find("body").getAttribute("data-view"), "d");
  assert.match(await el("explain").textContent(), /atteint les cordes/);
  assert.match(
    await el("guides").textContent(),
    /Touche · Do4MarteauÉtouffoir/,
  );
  await tap("marks");
  assert.equal(await el("guides").isVisible(), false);
  await tap("marks");
  assert.equal(await el("guides").isVisible(), true);
  await tap("pass");
  await el("from").selectOption("16");
  await el("to").selectOption("14");
  await hit(find("#bounds [type=submit]"));
  assert.match(await el("issue").textContent(), /suivre/);
  await el("to").selectOption("17");
  await el("loop").check();
  await hit(find("#bounds [type=submit]"));
  await el("rate").selectOption("0.5");
  assert.equal(await el("seek").inputValue(), "16");
  await tap("run");
  await el("rate").selectOption("0.75");
  await el("rate").selectOption("1");
  await find('#round:text-is("Tour 2")').waitFor();
  await tap("run");
  assert.equal(await find("body[data-running]").count(), 0);
  const position = await el("seek").inputValue();
  for (const name of ["scene", "table", "programme"]) {
    await tap("forward-design");
    assert.equal(new URL(page.url()).searchParams.get("variant"), name);
    assert.equal(await el("seek").inputValue(), position);
    assert.equal(await el("again").getAttribute("aria-pressed"), "true");
    assert.equal(
      await find('[data-pose="frappe"]').getAttribute("aria-pressed"),
      "true",
    );
    await tap("plain");
    await el("reveal").waitFor();
    assert.equal(await page.locator(".mast").isVisible(), false);
    assert.equal(await find(".transport").isVisible(), false);
    assert.equal(await find(".study").isVisible(), false);
    // The host resizes its iframe, then the nested ResizeObserver refits WebGL.
    const canvas = await find("#stage canvas").evaluate(async (node) => {
      for (let frame = 0; frame < 10; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (
          node.clientWidth === innerWidth &&
          node.clientHeight === innerHeight
        )
          break;
      }
      return node.getBoundingClientRect().toJSON();
    });
    assert.ok(
      canvas?.height > page.viewportSize().height * 0.9,
      JSON.stringify({ name, phone, canvas }),
    );
    if (phone) await tap("reveal");
    else await page.keyboard.press("Escape");
    await el("plain").waitFor();
  }
  await tap("design");
  await hit(find('#choices [data-variant="table"]'));
  await hit(find('[data-measure="25"]'));
  assert.equal(await el("seek").inputValue(), "25");
  assert.equal(await el("again").getAttribute("aria-pressed"), "false");
  await hit(find('[data-measure="16"]'));
  assert.equal(await el("mark").textContent(), "Stretto");
  await tap("free");
  await el("register").waitFor();
  await tap("register");
  await find("#range:focus").waitFor();
  await page.keyboard.press("Escape");
  await find("#register:focus").waitFor();
  if (!phone) await tap("keyboard");
  await el("latch").check();
  await hit(find('[data-midi="60"]'));
  await tap("pedal");
  assert.equal(await el("pedal").getAttribute("aria-pressed"), "true");
  assert.equal(await find("#board [aria-pressed=true]").count(), 1);
  await tap("library");
  assert.equal(await find("#board [aria-pressed=true]").count(), 0);
  assert.equal(await el("pedal").getAttribute("aria-pressed"), "false");
  assert.equal(await el("seek").inputValue(), "16");
  await observe("contemplation");
  await hit(page.locator('.mast [aria-label="Plein écran"]'));
  await find("body.wide").waitFor({ state: "attached" });
  await tap("shrink");
  await find("body:not(.wide)").waitFor();
  if (!phone) {
    await tap("forward-design");
    await el("seek").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await el("seek").inputValue(), "17");
    assert.equal(await find("body").getAttribute("data-variant"), "programme");
    await el("back-design").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await find("body").getAttribute("data-variant"), "scene");
    await page.reload();
    await find("#stage canvas").waitFor();
    assert.equal(await el("seek").inputValue(), "17");
    assert.equal(await find("body").getAttribute("data-variant"), "scene");
    await hit(
      page.locator(".mast nav").getByRole("button", { name: "Comprendre" }),
    );
    await page
      .locator('.lab[data-mode="comprendre"][data-ready="true"]')
      .waitFor();
    assert.equal(await page.locator("iframe").count(), 0);
    await hit(page.locator(".mast nav").getByRole("button", { name: "Jouer" }));
    await find("#stage canvas").waitFor();
    assert.equal(await el("seek").inputValue(), "17");
  }
  console.log(
    phone ? "Toucher simulé" : "Clavier et pointeur",
    "· fiche, passage, tour, masquage, arrêt et retour OK",
  );
  for (const [width, height] of phone
    ? [
        [390, 844],
        [844, 390],
        [320, 650],
        [568, 320],
      ]
    : [[1366, 880]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    for (const view of ["contemplation", "analyse"]) {
      await observe(view);
      for (const variant of expected) {
        const index = expected.indexOf(
          await find("body").getAttribute("data-variant"),
        );
        if (expected[index] !== variant)
          await tap(
            expected[(index + 1) % 3] === variant
              ? "forward-design"
              : "back-design",
          );
        assert.equal(await find("body").getAttribute("data-variant"), variant);
        await inspect(el("lab"), [width, view, variant].join(" "));
      }
    }
  }
  assert.equal(await page.evaluate(() => window.contexts), 0);
  assert.equal(await el("lab").evaluate(() => window.contexts), 0);
  await page.close();
}
async function compare() {
  const page = await browser.newPage({
    locale: "fr-FR",
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(9000);
  page.on("pageerror", (error) => errors.push(String(error)));
  const file = pathToFileURL(`${import.meta.dirname}/comparatif.html`).href;
  for (const url of [file, `${origin}/comparatif.html`]) {
    await page.goto(url);
    for (const [device, width, height] of [
      ["bureau", 1366, 880],
      ["mobile", 390, 844],
      ["paysage", 844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.locator(`nav [data-device="${device}"]`).click();
      for (const mode of ["contemplation", "analyse"]) {
        await page.locator(`nav [data-mode="${mode}"]`).click();
        const sizes = await page.locator("article img").evaluateAll((images) =>
          Promise.all(
            images.map(async (img) => {
              await img.decode();
              return [img.naturalWidth, img.naturalHeight];
            }),
          ),
        );
        assert.deepEqual(
          sizes,
          expected.map(() => [width, height]),
        );
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
  }
  await page.setViewportSize({ width: 1366, height: 880 });
  await page.locator("article .title a").last().click();
  const lab = page.frameLocator("iframe");
  await lab.locator("#stage canvas").waitFor();
  assert.equal(await lab.locator("#seek").inputValue(), "16");
  assert.equal(await lab.locator("#rate").inputValue(), "0.75");
  assert.equal(await lab.locator("#pass span").textContent(), "16–18");
  assert.equal(
    await lab.locator("#again").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await lab.locator('[data-pose="frappe"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await lab.locator("body[data-running]").count(), 0);
  await page.close();
  console.log(
    "Comparatif hors ligne et local · 18 captures et reprise de l’analyse OK",
  );
}
try {
  browser = await launch();
  console.log("Chrome", browser.version());
  await sample(false);
  await sample(true);
  await compare();
  for (const path of [
    "/jouer/60.m4a",
    "/audio/salamander/C4.mp3",
    "/lecture.csv",
    "/pedales.csv",
    "/preproduction.json",
    "/preview.mjs",
  ]) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  console.log(layouts.length, "dispositions contrôlées");
  if (errors.length) console.log(JSON.stringify(errors));
  assert.equal(errors.length, 0);
  console.log("Aucun appel audio ou externe, aucun débordement.");
} finally {
  await browser?.close();
  server.close();
}
