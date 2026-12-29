// Headless, same-origin interaction tests. No audio or score access.
import assert from "node:assert/strict";
import { launch } from "../../grand/browser.mjs";
import { preview } from "./preview.mjs";

const { server, origin } = await preview();
let browser;
const errors = [];
const layouts = [];

async function inspect(lab, where) {
  const state = await lab.evaluate(async (el) => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const broken = [];
    for (const item of el.querySelectorAll(
      "#repertoire button, #repertoire select, #seek, #subnav button, #subnav select",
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
  page.setDefaultTimeout(7800);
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
  await page.goto(`${origin}/`);
  const frame = page.frameLocator("iframe");
  const find = (s) => frame.locator(s);
  const el = (id) => find(`#${id}`);
  const hit = (locator) => (phone ? locator.tap() : locator.click());
  const tap = (id) => hit(el(id));
  const cell = (n) => find(`[data-measure="${n}"]`);
  const select = async (name) => {
    if (await find(".entrances").isVisible())
      await hit(find(`[data-enter=${name}]`));
    else if (await el("approach").isVisible())
      await el("approach").selectOption(name);
    else await tap(name);
    await find("body:not([data-moving])").waitFor();
    assert.equal(
      new URL(page.url()).searchParams.get("rep-vue") ?? "programme",
      name,
    );
  };
  const measure = async (n, active = false) => {
    if (n !== undefined) assert.equal(await el("seek").inputValue(), String(n));
    assert.equal(await el("pass").locator("span").textContent(), "16–18");
    assert.equal(await el("again").getAttribute("aria-pressed"), "true");
    assert.equal(await el("rate").inputValue(), "0.75");
    assert.equal((await find("body[data-running]").count()) === 1, active);
  };
  const grid = async () => {
    assert.equal(await find("[data-measure]").count(), 26);
    assert.equal(await find('[data-measure][tabindex="0"]').count(), 1);
    const visible = await find("[data-measure][aria-current=step]").evaluate(
      (node) => {
        const r = node.getBoundingClientRect();
        return (
          r.width > 0 &&
          node.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      },
    );
    assert.ok(visible, "La mesure courante doit rester visible");
  };
  const press = (key) => page.keyboard.press(key);
  const profile = phone ? "tactile" : "ordinateur";
  await find("#stage canvas").waitFor();
  const original = await find("#stage canvas").elementHandle();
  assert.equal(await find("#board button").count(), 88);
  assert.equal(await find("#proof,.transport").count(), 0);
  assert.equal(await el("library").getAttribute("aria-pressed"), "true");
  await inspect(el("lab"), `${profile} · programme`);
  await hit(find("[data-record]"));
  assert.match(await el("record").textContent(), /M25.C54P8/);
  assert.equal(new URL(page.url()).searchParams.get("rep-detail"), "fiche");
  if (phone) await hit(find("#record .primary"));
  else await press("Escape");
  await find("#record[open]").waitFor({ state: "detached" });
  if (!phone) {
    await find("[data-enter=contemplation]").focus();
    await press("Enter");
    await find("#contemplation:focus").waitFor();
    await find("#stage canvas").focus();
    await press("ArrowRight");
    await press("Home");
  } else await select("contemplation");
  await inspect(el("lab"), `${profile} · contemplation`);
  await hit(find('[data-camera="c"]'));
  await find('body[data-view="c"]:not([data-moving])').waitFor();
  await hit(find('[data-camera="e"]'));
  await find('body[data-view="e"]:not([data-moving])').waitFor();
  await tap("plain");
  await find("#reveal:visible").waitFor();
  assert.equal(await page.locator(".mast").isVisible(), false);
  assert.equal(await find(".transport").isVisible(), false);
  assert.equal(new URL(page.url()).searchParams.get("rep-detail"), "immersion");
  const size = await find("#stage canvas").evaluate(async (el) => {
    for (let i = 0; i < 8; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (el.clientHeight === innerHeight && el.clientWidth === innerWidth)
        break;
    }
    return [el.clientWidth, el.clientHeight];
  });
  const viewport = page.viewportSize();
  assert.deepEqual(size, [viewport.width, viewport.height]);
  if (phone) await tap("reveal");
  else await press("Escape");
  await el("plain").waitFor();
  await select("analyse");
  await grid();
  await hit(find('[data-pose="tenue"]'));
  assert.match(await el("explain").textContent(), /reste enfoncée/);
  await hit(find('[data-pose="repos"]'));
  assert.match(await el("explain").textContent(), /repose/);
  await hit(find('[data-pose="frappe"]'));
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
  await el("to").selectOption("12");
  await hit(find("#bounds [type=submit]"));
  assert.match(await el("issue").textContent(), /suivre/);
  await el("to").selectOption("18");
  await el("loop").check();
  await hit(find("#bounds [type=submit]"));
  await el("rate").selectOption("0.75");
  await measure(16);
  await grid();
  if (phone) await hit(cell(17));
  else {
    await cell(16).focus();
    for (const [key, n] of [
      ["ArrowRight", 17],
      ["ArrowDown", 22],
      ["Home", 0],
      ["End", 25],
      ["ArrowUp", 20],
      ["ArrowLeft", 19],
      ["ArrowLeft", 18],
      ["ArrowLeft", 17],
    ]) {
      await press(key);
      assert.equal(
        await find("[data-measure]:focus").getAttribute("data-measure"),
        String(n),
      );
    }
    await measure(16);
    await press("Space");
    await press("Tab");
    assert.equal(await find("[data-measure]:focus").count(), 0);
  }
  await measure(17);
  await inspect(el("lab"), `${profile} · analyse`);
  await select("contemplation");
  await measure(17);
  if (!phone) {
    await el("seek").focus();
    await press("ArrowRight");
    await measure(18);
    await press("ArrowLeft");
  }
  await tap("run");
  await select("analyse");
  await measure(undefined, true);
  await find('#round:text-is("Tour 2")').waitFor();
  await tap("run");
  await measure(undefined);
  assert.equal(
    await find('[data-pose="frappe"]').getAttribute("aria-pressed"),
    "true",
  );
  await hit(cell(17));
  await measure(17);
  await select("programme");
  assert.equal(
    await el("bookmark").textContent(),
    "Mesure 17 · Boucle 16–18 · 0,75×",
  );
  await select("analyse");
  await measure(17);
  await tap("run");
  await tap("free");
  await el("register").waitFor();
  assert.equal(await find("body[data-running]").count(), 0);
  await tap("register");
  await find("#range:focus").waitFor();
  const position = Number(await el("range").inputValue());
  await press("ArrowRight");
  assert.equal(Number(await el("range").inputValue()), position + 1);
  await press("Escape");
  await find("#register:focus").waitFor();
  if (!phone) {
    await tap("keyboard");
    await find('#board [data-midi="60"]').focus();
    await page.keyboard.down("Space");
    assert.equal(await find("#board [aria-pressed=true]").count(), 1);
    await page.keyboard.up("Space");
    assert.equal(await find("#board [aria-pressed=true]").count(), 0);
  } else {
    // Three contacts on the lower, unobstructed part of each white key.
    const touch = await page.context().newCDPSession(page);
    try {
      const points = await Promise.all(
        [60, 64, 67].map(async (n, id) => {
          const key = await find(`#board [data-midi="${n}"]`).boundingBox();
          return { id, x: key.x + key.width / 2, y: key.y + key.height * 0.8 };
        }),
      );
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: points,
      });
      assert.equal(await find("#board [aria-pressed=true]").count(), 3);
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.equal(await find("#board [aria-pressed=true]").count(), 0);
    } finally {
      await touch.detach();
    }
  }
  await el("latch").check();
  for (const n of [60, 64, 67]) await hit(find(`#board [data-midi="${n}"]`));
  await tap("pedal");
  assert.equal(await el("pedal").getAttribute("aria-pressed"), "true");
  assert.equal(await find("#board [aria-pressed=true]").count(), 3);
  await tap("library");
  assert.equal(await find("#board [aria-pressed=true]").count(), 0);
  assert.equal(await el("pedal").getAttribute("aria-pressed"), "false");
  assert.equal(await el("board").evaluate((el) => el.inert), true);
  await measure(17);
  await grid();
  assert.ok(
    await original.evaluate(
      (el) => el === document.querySelector("#stage canvas"),
    ),
  );
  console.log(
    profile,
    "· fiche, clavier, maintien, pédale, horloge continue et reprise OK",
  );
  await hit(page.locator('.mast [aria-label="Plein écran"]'));
  // In fullscreen the lab is fixed and its parent body can have zero height.
  await find("body.wide").waitFor({ state: "attached" });
  await find("body.wide #stage canvas").waitFor();
  await el("shrink").waitFor();
  await tap("shrink");
  await find("body:not(.wide)").waitFor({ state: "attached" });
  await page.waitForFunction(() => !document.fullscreenElement);
  await find("#stage canvas").waitFor();
  if (phone) {
    for (const [width, height] of [
      [844, 390],
      [320, 650],
      [568, 320],
      [768, 1024],
      [1024, 600],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(140);
      await measure(17);
      await grid();
      await inspect(el("lab"), `${width} · analyse`);
      await select("programme");
      await inspect(el("lab"), `${width} · programme`);
      await select("contemplation");
      await inspect(el("lab"), `${width} · contemplation`);
      await measure(17);
      await select("analyse");
    }
  } else {
    await page.reload();
    await find("#stage canvas").waitFor();
    await measure(17);
    for (const key of ["mesure", "vue", "detail", "vitesse"])
      assert.equal(new URL(page.url()).searchParams.has(key), false);
    await hit(
      page.locator(".mast nav").getByRole("button", { name: "Comprendre" }),
    );
    await page
      .locator('.lab[data-mode="comprendre"]')
      .getByRole("heading", { name: "Du geste au son" })
      .waitFor();
    assert.equal(await page.locator("iframe").count(), 0);
    await hit(page.locator(".mast nav").getByRole("button", { name: "Jouer" }));
    await find("#stage canvas").waitFor();
    await measure(17);
    await hit(cell(25));
    assert.equal(await el("again").getAttribute("aria-pressed"), "false");
    assert.equal(await find("[data-range]").count(), 0);
    await hit(cell(0));
    assert.equal(await el("seek").inputValue(), "0");
  }
  assert.equal(await page.evaluate(() => window.contexts), 0);
  assert.equal(await el("lab").evaluate(() => window.contexts), 0);
  await page.close();
}
try {
  browser = await launch();
  console.log("Chrome", browser.version());
  await sample(true);
  await sample(false);
  for (const path of [
    "/jouer/60.m4a",
    "/audio/salamander/C4.mp3",
    "/lecture.csv",
    "/pedales.csv",
    "/preproduction.json",
    "/preview.mjs",
    "/temoin/lecture.csv",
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
