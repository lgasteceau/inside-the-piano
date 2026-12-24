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
      assert.match(file, /^[-\w]+\.(?:png|jpg|css|html|js|webm)$/);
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
  await page.goto(`${gallery}index.html?photo=levers-rouleau#photos`);
  await locate('#strips[data-photo="levers-rouleau"]').waitFor();
  const narrow = devices[layout].width <= 760;
  await check("comparateur", narrow ? 1 : 3);
  assert.equal(await locate("#theme option").count(), 6);
  assert.equal(await locate("#all-sheets a").count(), 6);
  const photoRows = await page.evaluate(() => window.pianoReport.sets);
  const deck = [];
  if (narrow) {
    for (const panel of ["A", "B", "R", "all"]) {
      await locate(`#mobile-compare [data-panel=${panel}]`).click();
      await check("", panel === "all" ? 3 : 1);
      if (panel !== "all")
        assert.equal(
          await locate("#strips figure:visible").getAttribute("data-panel"),
          panel,
        );
    }
  }
  for (const s of photoRows) {
    await locate("#theme").selectOption(s.id);
    for (const [j, l] of s.levels.entries()) {
      await locate("#levels button").nth(j).click();
      assert.equal(await locate("#strips").getAttribute("data-photo"), l.id);
      assert.equal(await locate("#levels [aria-pressed=true]").count(), 1);
      const shown = await locate("#strips img").evaluateAll((els) =>
        els.map((img) => img.getAttribute("src")),
      );
      assert.deepEqual(shown, [s.photo, l.A, l.B]);
      const url = new URL(page.url());
      assert.equal(url.searchParams.get("photo"), l.id);
      const credit = await locate("#provenance").textContent();
      assert(credit.includes(s.credit));
      assert.equal(
        await locate("#timeline-focus").getAttribute("href"),
        l.timeline,
      );
      assert.match(
        l.timeline,
        /a=pianov211&b=pianov211&vue=(v211p[01]\d)a&vueB=\1b&mode=duo/,
      );
      assert.equal(
        await locate("#provenance a").first().getAttribute("href"),
        s.source,
      );
      if (s.terms)
        assert.equal(
          await locate("#provenance a").last().getAttribute("href"),
          s.terms,
        );
      await check("", 3);
      const ratios = await locate("#strips img").evaluateAll((els) =>
        els.map((img) => img.naturalWidth / img.naturalHeight),
      );
      assert(Math.abs(ratios[0] - l.sheet[0] / l.sheet[1]) < 0.003);
      assert(ratios.slice(1).every((r) => r === 4 / 3));
      deck.push(l.id);
    }
  }
  await locate("#theme").selectOption("reglage");
  await locate("#levels button").nth(1).click();
  await locate("#pins").click();
  assert.equal(await locate("#legend > span").count(), 3);
  assert.equal(await locate(".point:visible").count(), 9);
  await check("reperes", 3);
  await locate("#glass").focus();
  await page.keyboard.press("End");
  assert.equal(await locate("#glass").inputValue(), "300");
  const transforms = () =>
    locate(".plane").evaluateAll((els) =>
      els.map((el) => {
        const mat = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        const box = el.getBoundingClientRect();
        // Grid tracks at 1024 px differ by 1/64 CSS px. Check the
        // location within each field, independently of that rounding.
        return [
          mat.a,
          ((mat.m41 * mat.a) / box.width).toFixed(5),
          ((mat.m42 * mat.d) / box.height).toFixed(5),
        ].join("/");
      }),
    );
  const abc = await transforms();
  assert.equal(new Set(abc).size, 1);
  assert.equal(abc[0], "3/0.00000/0.00000");
  const lens = locate(".viewport").first();
  await lens.focus();
  await page.keyboard.press("ArrowRight");
  const moved = await transforms();
  assert.equal(new Set(moved).size, 1);
  assert.notDeepEqual(abc, moved);
  assert.equal(moved[0], "3/-0.07000/0.00000");
  if (narrow) {
    await locate("#mobile-compare [data-panel=B]").tap();
    assert.equal((await transforms())[2], moved[2]);
    await locate("#mobile-compare [data-panel=all]").tap();
  }
  await locate("#restore").click();
  assert.equal(await locate("#glass").inputValue(), "100");
  assert(await locate("#restore").isDisabled());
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
    if (i === 2) assert.match(gap, /1,50 mm/);
    if (i === 3) assert.match(gap, /0,00 mm/);
  }
  await link("reglage");
  await check("reglage", 2);
  assert.equal(await locate("#times button").count(), 5);
  for (const [j, key] of [
    "levee",
    "echappement",
    "frappe",
    "retour",
    "etouffement",
  ].entries()) {
    const btn = locate("#times button").nth(j);
    await btn.click();
    assert.equal(await btn.getAttribute("aria-pressed"), "true");
    assert.equal(await locate("#times").getAttribute("data-current"), key);
    assert.match(
      await locate("#reg-live").getAttribute("href"),
      new RegExp(`phase=${key}`),
    );
    const caption = await locate("#regulation figcaption").allTextContents();
    if (j === 0) assert(caption.every((t) => t.includes("23,00 mm")));
    if (j === 1) assert(caption.every((t) => t.includes("1,50 mm")));
    if (j === 4 || j === 0)
      assert.equal(
        await locate("#regulation figure:last-child dd").first().textContent(),
        "0,00 mm",
      );
    await check(j === 4 ? "amorti" : "", 2);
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
    await locate("#grid").click();
    await check(id === "photokeys" ? "lineup" : "", 2);
    await locate("#grid").click();
    const [a, b] = await page.evaluate(() =>
      ["original", "calibrated"].map((k) => document.getElementById(k).href),
    );
    assert.equal(new URL(a).search, new URL(b).search);
    assert.notEqual(new URL(a).origin, new URL(b).origin);
    assert.match(await locate("#left").getAttribute("src"), /^A-/);
    assert.match(await locate("#right").getAttribute("src"), /^B-/);
    assert.match(
      await locate("#timeline").getAttribute("href"),
      /a=pianov21&b=pianov211/,
    );
  }
  await link("maquette");
  const cases = await locate("#interface option").evaluateAll((els) =>
    els.map((e) => e.value),
  );
  assert.equal(cases.length, 45);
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
  if (!process.env.PIANO_DRAFT) {
    assert.equal(await locate("#bench tbody tr").count(), 16);
    assert.equal(await locate("#repeat tbody tr").count(), 5);
    assert.equal(await locate("#trips tbody tr").count(), 3);
    assert.equal(await locate("#config tbody tr").count(), 6);
    assert((await locate("#sampling tbody tr").count()) >= 10);
    assert.equal(await locate("#burst tbody tr").count(), 8);
    assert((await locate("#audio tbody tr").count()) >= 6);
  }
  await link("sources");
  await check("sources", 0);
  await page.goto(`${gallery}index.html?paire=photokeys#temoins`);
  await page.waitForFunction(
    () =>
      window.pianoReport &&
      document.getElementById("left").src.includes("A-photokeys.png"),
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
    photos: deck,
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
