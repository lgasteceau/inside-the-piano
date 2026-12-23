import assert from "node:assert/strict";
import { join } from "node:path";
import {
  destination,
  devices,
  home,
  launch,
  pageFor,
  save,
} from "./browser.mjs";

const local = process.env.PIANO_REVIEW;
const root = await destination();
const browser = await launch(),
  errors = [],
  checks = [];
const gallery = `${home}review/`;
async function screen(layout) {
  const page = await pageFor(browser, devices[layout], errors);
  if (local)
    await page.route(`${gallery}**`, (r) => {
      const file = new URL(r.request().url()).pathname.split("/").pop();
      assert.match(file, /^[-\w]+\.(?:png|css|html|js|webm)$/);
      return r.fulfill({ path: join(local, file) });
    });
  const locate = (s) => page.locator(s);
  const frames = async () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      const shown = [...document.images].filter((el) => el.clientWidth > 0);
      await Promise.all(shown.map((img) => img.decode()));
      const bad = [
        ...document.querySelectorAll(
          "button,select,a,section:not([hidden]) h2",
        ),
      ].filter(
        (el) => el.clientWidth > 0 && el.clientWidth + 1 < el.scrollWidth,
      );
      return {
        pictures: shown.length,
        width: document.documentElement.clientWidth,
        scroll: document.body.scrollWidth,
        overflow: bad.map((el) => el.id || el.textContent),
        fonts: [...document.fonts].map((f) => f.status),
      };
    });
  const check = async (id, pictures) => {
    const proof = await frames();
    assert.equal(proof.scroll, proof.width, `${layout} ${id} width`);
    assert(proof.fonts.every((e) => e === "loaded"));
    assert.deepEqual(proof.overflow, [], `${layout} ${id} overflow`);
    assert.equal(proof.pictures, pictures, `${layout} ${id} images`);
    if (id)
      await page.screenshot({
        path: join(root, `${layout}-${id}.png`),
        fullPage: true,
        scale: "css",
      });
  };
  const link = async (section) => {
    await locate(`nav a[href="#${section}"]`).click();
    await locate(`#${section}:visible`).waitFor();
  };
  await page.goto(`${gallery}index.html?phase=frappe#phases`);
  await page.waitForSelector("#stops button");
  await check("phases", 3);
  assert.equal(await locate("#stops").getAttribute("data-phase"), "frappe");
  for (let i = 0; i < 8; i++) {
    await locate("#stops button").nth(i).click();
    assert.equal(await locate("#stops button[aria-pressed=true]").count(), 1);
    assert.match(
      await locate("#lesson-live").getAttribute("href"),
      new RegExp(`phase=${await locate("#stops").getAttribute("data-phase")}`),
    );
    await check("", 3);
    const gap = await page.locator("#current .kicker").textContent();
    assert.match(gap, /\d+,\d\d mm/);
    if (i === 2) assert.match(gap, /1,35 mm/);
    if (i === 3) assert.match(gap, /0,00 mm/);
  }
  await link("temoins");
  await check("volet", 2);
  const range = locate("#slider");
  await range.focus();
  await page.keyboard.press("Home");
  assert.equal(await range.inputValue(), "0");
  await page.keyboard.press("End");
  assert.equal(await range.inputValue(), "1000");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  assert.equal(await range.inputValue(), "1");
  await page.evaluate(() => {
    const el = document.querySelector("#slider");
    el.value = 500;
    el.dispatchEvent(new Event("input"));
  });
  const options = await locate("#pair option").evaluateAll((els) =>
    els.map((e) => e.value),
  );
  assert.equal(options.length, 19);
  for (const id of layout === "desktop"
    ? options
    : ["photokeys", "dkghost", "dkcheck"]) {
    await locate("#pair").selectOption(id);
    await check("", 2);
    if (await locate("#D").isEnabled()) {
      await locate("#D").click();
      assert.match(await locate("#left").getAttribute("src"), /^D-/);
      await locate("#grid").click();
      await check(id === "photokeys" ? "lineup" : "", 3);
      await locate("#grid").click();
      await locate("#K").click();
    }
    assert.match(await locate("#left").getAttribute("src"), /^K-/);
    assert.match(await locate("#right").getAttribute("src"), /^V-/);
    assert.match(
      await locate("#timeline").getAttribute("href"),
      /a=grandkey&b=pianov20/,
    );
  }
  await link("maquette");
  const cases = await locate("#interface option").evaluateAll((els) =>
    els.map((e) => e.value),
  );
  assert.equal(cases.length, 16);
  for (const id of layout === "desktop"
    ? cases
    : ["observer", "m3", "tabletteexp", "mobileexp"]) {
    await locate("#interface").selectOption(id);
    await check(
      id === "m3" ? "interface" : id === "mobileexp" ? "phone" : "",
      2,
    );
  }
  await link("mesures");
  await check("times", 0);
  assert.equal(await locate("#bench tbody tr").count(), 12);
  assert.equal(await locate("#trips tbody tr").count(), 3);
  await link("sources");
  await check("sources", 0);
  await page.goto(`${gallery}index.html?source=D&paire=photokeys#temoins`);
  await page.waitForFunction(
    () =>
      window.pianoReport &&
      document.getElementById("left").src.includes("D-photokeys.png"),
  );
  await check("d", 2);
  if (!local && layout === "desktop") {
    const links = await page.evaluate(() => [
      ...new Set(
        [...document.links]
          .filter((a) => a.href.startsWith(location.origin) && !a.hash)
          .map((a) => a.href),
      ),
    ]);
    for (const url of links) {
      const res = await page.request.head(url);
      assert.equal(res.status(), 200, url);
    }
    await page.goto(home);
    await page.locator("footer a").waitFor();
    assert.equal(
      await locate("footer a").getAttribute("href"),
      "/review/index.html",
    );
  }
  const now = {
    layout,
    pairs: options.length,
    screens: cases.length,
    errors: errors.length,
  };
  checks.push(now);
  console.log(now);
  await page.close();
}
try {
  for (const layout of (
    process.env.PIANO_LAYOUT || "desktop,tablet,mobile,small"
  ).split(","))
    await screen(layout);
  assert.deepEqual(errors, []);
} finally {
  await save(root, "report.json", {
    checks,
    errors,
    browser: browser.version(),
  });
  await browser.close();
}
