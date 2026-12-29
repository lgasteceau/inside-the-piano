// Static gallery with either file:// or the loopback preview, then its live routes.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { launch } from "../../grand/browser.mjs";
import { preview } from "./preview.mjs";

const { origin, server } = await preview();
const sections = ["programme", "contemplation", "analyse"];
const references = ["programme", "scene", "table"];
const formats = [
  ["bureau", 1366, 880],
  ["mobile", 390, 844],
  ["paysage", 844, 390],
];
const errors = [];
const paths = new Map();
let browser;

async function compare(url) {
  const page = await browser.newPage({ locale: "fr-FR" });
  const offline = url.startsWith("file:");
  page.setDefaultTimeout(7500);
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("request", (r) => {
    const allowed = offline ? "file:" : `${origin}/`;
    if (!r.url().startsWith(allowed) && !r.url().startsWith("data:"))
      errors.push(r.url().slice(0, 120));
  });
  await page.goto(url);
  const hits = new Set();
  for (const [device, w, h] of formats) {
    await page.setViewportSize({ width: w, height: h });
    await page.locator(`nav [data-device=${device}]`).click();
    for (const step of sections) {
      await page.locator(`[data-step=${step}]`).click();
      const more = page.locator("#more");
      const details =
        step === "programme"
          ? ["fiche"]
          : step === "contemplation"
            ? ["immersion"]
            : [];
      assert.equal(await more.isVisible(), details.length > 0);
      for (const scenario of [step, ...details]) {
        if (step !== scenario) await more.click();
        const results = await page.locator("article").evaluateAll((cards) =>
          Promise.all(
            cards.map(async (card) => {
              const img = card.querySelector("img");
              await img.decode();
              return {
                size: [img.naturalWidth, img.naturalHeight],
                path: img.src,
                live: card.querySelector(".try").href,
                preview: card.querySelector(".shot").href,
              };
            }),
          ),
        );
        assert.equal(results.length, 2);
        for (const [i, result] of results.entries()) {
          assert.deepEqual(result.size, [w, h]);
          assert.equal(result.preview, result.path);
          assert.equal(
            new URL(result.live).origin,
            offline ? "http://127.0.0.1:5762" : origin,
          );
          hits.add(result.path);
          if (!offline) paths.set(i ? scenario : `temoin-${step}`, result.live);
        }
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (step !== scenario) await more.click();
      }
    }
    const board = await page.locator("#sheet").evaluate((a) => a.href);
    await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
    }, board);
  }
  await page.setViewportSize({ width: 320, height: 650 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.equal(hits.size, 24);
  console.log(
    offline ? "Hors ligne" : "Local",
    hits.size,
    "captures lues, 3 planches OK",
  );
  await page.close();
}

async function live() {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 880 },
    reducedMotion: "reduce",
    locale: "fr-FR",
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      ![`${origin}/`, "data:", "blob:"].some((prefix) =>
        r.url().startsWith(prefix),
      ) ||
      /audio\/|\.m4a|\.mid|\.csv|\.flac|\.mp3|\.wav|\/jouer\//.test(r.url())
    )
      errors.push(r.url().slice(0, 144));
  });
  p.setDefaultTimeout(8000);
  const q = (s) => p.frameLocator("iframe").locator(s);
  for (const [key, url] of paths) {
    const isRef = key.startsWith("temoin-");
    const step =
      key === "immersion"
        ? "contemplation"
        : key === "fiche"
          ? "programme"
          : key.replace("temoin-", "");
    await p.goto(url);
    await q("#stage canvas").waitFor();
    assert.equal(
      await q("body").getAttribute("data-variant"),
      references[sections.indexOf(step)],
    );
    assert.equal(await q("body[data-running]").count(), 0);
    assert.equal(
      await q(".entrances").isVisible(),
      !isRef && step === "programme",
    );
    assert.equal(await q("#record[open]").count(), Number(key === "fiche"));
    assert.equal(await q("#reveal").isVisible(), key === "immersion");
    if (key === "fiche" || key === "immersion") {
      await p.keyboard.press("Escape");
      await p.waitForURL((url) => !url.searchParams.has("rep-detail"));
      assert.equal(await q("#record[open]").count(), 0);
      assert.equal(await q("#reveal").isVisible(), false);
    }
    if (step === "analyse") {
      assert.equal(await q("#rate").inputValue(), "0.75");
      assert.equal(await q("#seek").inputValue(), "16");
      assert.equal(await q("#pass span").textContent(), "16–18");
      assert.equal(await q("#again").getAttribute("aria-pressed"), "true");
      assert.equal(
        await q("[data-pose=frappe]").getAttribute("aria-pressed"),
        "true",
      );
    }
  }
  assert.equal(paths.size, 8);
  console.log("8 liens vers les témoins et les états de l’hybride vérifiés");
  await p.goto(`${origin}/?rep-jeu=libre`);
  await q("#register").waitFor();
  assert.equal(await q("#free").getAttribute("aria-pressed"), "true");
  await q("#library").click();
  await q(".entrances").waitFor();
  assert.equal(new URL(p.url()).searchParams.has("rep-jeu"), false);
  const redirect = await fetch(`${origin}/temoin/comparatif.html`);
  assert.equal(redirect.url, `${origin}/comparatif.html`);
  console.log("Accès direct au jeu libre et retour au programme vérifiés");
  await p.close();
}

try {
  browser = await launch();
  await compare(pathToFileURL(`${import.meta.dirname}/comparatif.html`).href);
  await compare(`${origin}/comparatif.html`);
  await live();
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
}
