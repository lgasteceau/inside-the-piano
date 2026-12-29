import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";

const output = new URL("../../build/revue2142/", import.meta.url);
const review = new URL("review/v2142/", import.meta.url);
await mkdir(output, { recursive: true });
await mkdir(review, { recursive: true });
const browser = await launch();
const evidence = [];
const selector = ".rendering,.finish-toggle,#felt-choices";

// Keep the panel open across a rotation, then double just the controls'
// text. Browser zoom alone would also change the CSS viewport.
async function checkReflow(page, panel) {
  for (const [width, height] of [
    [568, 320],
    [320, 650],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await panel.evaluate(async (panel, enlarge) => {
      const settle = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      await settle();
      if (enlarge) {
        const text = [
          ...document.querySelectorAll(".dock *, #register-panel *"),
        ].filter((e) =>
          [...e.childNodes].some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
          ),
        );
        const size = text.map(
          (e) => 2 * parseFloat(getComputedStyle(e).fontSize),
        );
        text.forEach((e, i) => {
          e.style.fontSize = `${size[i]}px`;
        });
        await settle();
      }
      const missed = [
        ...document.querySelectorAll(
          ".dock button,.dock label,#register-panel button,#range",
        ),
      ]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width &&
            (r.width < 44 ||
              r.height < 44 ||
              !el.contains(
                document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                ),
              ))
          );
        })
        .map((el) => el.id || el.className || el.getAttribute("aria-label"));
      return {
        open: panel.matches(":popover-open"),
        overflow: Math.max(
          document.documentElement.scrollWidth - innerWidth,
          panel.scrollWidth - panel.clientWidth,
        ),
        missed,
      };
    }, width === 320);
    assert.deepEqual(result, { open: true, overflow: 0, missed: [] });
  }
  await page.keyboard.press("Escape");
  await page.frameLocator("iframe").locator("#register:focus").waitFor();
}

async function compare(reference, mobile) {
  const { origin, server, manifest } = await preview(
    0,
    reference ? "2.14.1" : false,
  );
  const width = mobile ? 390 : 1366,
    height = mobile ? 844 : 880;
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale: "fr-FR",
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const data = { version: manifest.version, id: manifest.id, width };
  const grab = async (y, h) =>
    `data:image/png;base64,${(await p.screenshot({ clip: { x: 0, y, width, height: h } })).toString("base64")}`;
  try {
    const nav = (name) =>
      p.locator(".mast nav").getByRole("button", { name, exact: true }).click();
    await p.goto(`${origin}/?inspect`);
    await p.waitForSelector(".lab[data-ready=true]");
    const checkFinish = async () => {
      assert.equal(await p.locator(selector).count(), reference ? 1 : 0);
      assert.equal(
        await p.evaluate(() => window.pianoVisit.rendering.getState()),
        "C",
      );
    };
    await checkFinish();
    const header = await grab(0, mobile ? 95 : 69);
    if (!reference) {
      await nav("Anatomie");
      await p.locator(".catalog button").first().waitFor();
      await checkFinish();
      await p.locator(".mast .fullscreen").click();
      await p.locator(".shrink").waitFor();
      await checkFinish();
      await p.locator(".shrink button").first().click();
      await p.goto(`${origin}/?inspect&mode=comprendre&parcours=geste`);
      await p.waitForSelector(".lab[data-ready=true]");
      await checkFinish();
    }
    await nav("Jouer");
    const f = p.frameLocator("iframe");
    const el = (id) => f.locator(`#${id}`);
    await f.locator("#stage canvas").waitFor();
    await p.waitForTimeout(360);
    Object.assign(
      data,
      await f.locator(".dock").evaluate((dock) => ({
        scene: document.getElementById("stage").clientHeight,
        dock: dock.offsetHeight,
        controls: [...dock.querySelectorAll("button,input")]
          .filter((e) => e.offsetWidth)
          .map((e) => e.id),
        miniature: !!document.getElementById("map").offsetWidth,
      })),
    );
    assert.equal(data.miniature, reference);
    const view = mobile ? await grab(0, height) : await grab(height - 118, 118);
    let opened;
    if (!reference) {
      const trigger = el("register"),
        slider = el("range");
      assert.match(await trigger.ariaSnapshot(), /Registre/);
      const open = async () => {
        if (mobile) await trigger.tap();
        else await trigger.press("Enter");
        await f.locator("#range:focus").waitFor();
      };
      await open();
      if (mobile) opened = await grab(0, height);
      assert.equal(await f.locator("#mini i").count(), 88);
      assert.equal((await slider.boundingBox()).height, 44);
      await p.keyboard.press("Home");
      assert.match(await slider.getAttribute("aria-valuetext"), /^La0/);
      await el("next").click();
      assert.equal(await slider.inputValue(), "7");
      await el("prev").click();
      assert.equal(await slider.inputValue(), "0");
      if (mobile) {
        const r = await slider.boundingBox();
        await p.touchscreen.tap(r.x + r.width * 0.76, r.y + r.height / 2);
        assert.ok(Number(await slider.inputValue()) > 7);
      }
      await slider.press("End");
      assert.match(await slider.getAttribute("aria-valuetext"), /Do8$/);
      await p.keyboard.press("Escape");
      await f.locator("#register:focus").waitFor();
      assert.equal(await el("map").isVisible(), false);
      const max = Number(await slider.inputValue());
      await trigger.press("ArrowLeft");
      assert.equal(Number(await slider.inputValue()), max - 7);
      await trigger.press("ArrowRight");
      assert.equal(Number(await slider.inputValue()), max);
      if (!mobile) await el("keyboard").click();
      await f.locator('[data-midi="108"]').focus();
      await p.keyboard.press("Home");
      await f.locator('[data-midi="21"]:focus').waitFor();
      await el("latch").check();
      for (const n of [21, 24, 28])
        await f.locator(`[data-midi="${n}"]`).click();
      await el("pedal").click();
      await open();
      await slider.press("End");
      assert.match(await el("summary").textContent(), /3 hors champ/);
      assert.equal(await f.locator("#mini .on").count(), 3);
      await f.getByRole("button", { name: "Fermer le registre" }).click();
      await f.locator("#register-panel").waitFor({ state: "hidden" });
      await el("d").click();
      assert.equal(await f.locator("#board [aria-pressed=true]").count(), 3);
      assert.equal(await el("pedal").getAttribute("aria-pressed"), "true");
      await el("stop").click();
      assert.equal(await f.locator("#board [aria-pressed=true]").count(), 0);
      assert.equal(await el("pedal").getAttribute("aria-pressed"), "false");
      if (mobile) {
        await open();
        await checkReflow(p, el("register-panel"));
        await p.setViewportSize({ width, height });
      }
      await p.goto(`${origin}/?etude=feutres`);
      await p.waitForSelector(".lab[data-ready=true]");
      for (const id of ["A", "B", "C"]) {
        const button = p
          .locator(".rendering")
          .getByRole("button", { name: `${id} ·` });
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"), "true");
      }
      await p.reload();
      await p.locator(".rendering").waitFor();
      await p.goto(`${origin}/?inspect`);
      await p.waitForSelector(".lab[data-ready=true]");
      await checkFinish();
    }
    assert.deepEqual(errors, []);
    console.log(data);
    evidence.push(data);
    return { header, view, opened };
  } finally {
    await p.close();
    server.close();
  }
}

async function board(mobile, before, after) {
  const p = await browser.newPage({
    viewport: { width: mobile ? 1242 : 1406, height: 1050 },
  });
  const section = (title, body) =>
    `<section><h2>${title}</h2>${body}</section>`;
  const img = (src) => `<img alt="" src="${src}">`;
  const pair = (shot) =>
    `<h3>Bandeau d’Observer</h3>${img(shot.header)}<h3>Commandes de Jouer</h3>${img(shot.view)}`;
  const content = mobile
    ? section("V2.14.1 · Témoin", img(before.view)) +
      section("V2.14.2 · Jouer", img(after.view)) +
      section("V2.14.2 · Registre", img(after.opened))
    : section("V2.14.1 · Témoin", pair(before)) +
      section("V2.14.2 · En revue", pair(after));
  await p.setContent(
    `<style>body{margin:0;background:#ede5d7;color:#422821}main{display:flex;flex-direction:${mobile ? "row" : "column"};padding:20px;gap:16px}section{border-radius:8px;overflow:hidden;background:#fcfaf4;box-shadow:0 0 0 1px #cabda9}h2{font:600 16px system-ui;margin:0;padding:10px 16px;border-bottom:1px solid #d5c9b8}h3{font:500 14px system-ui;margin:0;padding:9px 16px;background:#f4ede3;color:#704b39}img{display:block}</style><main>${content}</main>`,
  );
  await p.locator("main").screenshot({
    quality: 82,
    path: fileURLToPath(
      new URL(mobile ? "mobile-compare.jpg" : "bureau-compare.jpg", review),
    ),
  });
  await p.close();
}
try {
  for (const mobile of [false, true]) {
    const before = await compare(true, mobile);
    const after = await compare(false, mobile);
    await board(mobile, before, after);
  }
  await writeFile(
    new URL("comparaison.json", output),
    JSON.stringify(evidence, null, 2),
  );
} finally {
  await browser.close();
}
