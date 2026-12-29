// Compare identical cameras and manual poses. The cursor is always stopped.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { launch } from "../../grand/browser.mjs";
import { variants } from "./parts.mjs";
import { preview } from "./preview.mjs";

const output = join(import.meta.dirname, "review");
await mkdir(output, { recursive: true });
const entries = Object.entries(variants);
const modes = ["contemplation", "analyse"];
const screens = [
  ["bureau", 1366, 880],
  ["mobile", 390, 844],
  ["paysage", 844, 390],
];
const letters = "abc";
const path = (key, device, mode) =>
  join(output, `${key}-${device}-${mode}.webp`);
const errors = [];
const { origin, server } = await preview();
let browser;

async function capture(device, width, height) {
  const touch = device !== "bureau";
  const page = await browser.newPage({
    viewport: { width, height },
    locale: "fr-FR",
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15500);
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("request", (r) => {
    if (
      ![`${origin}/`, "data:", "blob:"].some((prefix) =>
        r.url().startsWith(prefix),
      ) ||
      /audio\/|\.m4a|\.mid|\.csv|\.flac|\.mp3|\.wav|\/jouer\//.test(r.url())
    )
      errors.push(r.url().slice(0, 120));
  });
  const frame = page.frameLocator("iframe");
  const el = (id) => frame.locator(`#${id}`);
  await page.goto(`${origin}/?variant=programme&revue=0`);
  await frame.locator("#stage canvas").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await el("lab").evaluate(() => document.fonts.ready);
  for (const mode of modes) {
    if (mode === "analyse") {
      if (await el("approach").isVisible())
        await el("approach").selectOption("analyse");
      else await el("analyse").click();
      await el("pass").click();
      await el("from").selectOption("16");
      await el("to").selectOption("18");
      await el("loop").check();
      await frame.locator("#bounds [type=submit]").click();
      await el("rate").selectOption("0.75");
      await frame.locator('[data-pose="frappe"]').click();
    }
    for (const [i, [name]] of entries.entries()) {
      await frame
        .locator(`#choices [data-variant="${name}"]`)
        .evaluate((el) => el.click());
      await page.waitForTimeout(320);
      const info = await el("lab").evaluate(() => {
        const work = document.querySelector(".work h1");
        return {
          name: document.body.dataset.variant,
          camera: document.body.dataset.view,
          at: Number(document.getElementById("seek").value),
          title:
            work.offsetWidth > 0 && getComputedStyle(work).clipPath === "none",
          overflow: [
            document.documentElement.scrollWidth - innerWidth,
            document.documentElement.scrollHeight - innerHeight,
          ],
          studio: document.querySelector("#stage canvas").clientHeight,
        };
      });
      console.log(device, mode, name, info.studio, "px");
      assert.equal(info.name, name);
      assert.equal(info.camera, mode === "analyse" ? "d" : "e");
      assert.equal(info.at, mode === "analyse" ? 16 : 0);
      assert.ok(info.title && info.studio > 120);
      assert.deepEqual(info.overflow, [0, 0]);
      const shot = await page.screenshot({
        type: "png",
        animations: "disabled",
      });
      await sharp(shot)
        .webp({ quality: 82, effort: 5 })
        .toFile(path(letters[i], device, mode));
    }
  }
  await page.close();
}

async function board(device, width, height) {
  const horizontal = device === "paysage";
  const w = device === "bureau" ? 754 : device === "mobile" ? 390 : 765;
  const h = Math.round((w * height) / width);
  const gap = device === "mobile" ? 18 : 22;
  const title =
    device === "bureau"
      ? "Ordinateur"
      : device === "mobile"
        ? "Téléphone"
        : "Paysage";
  const size = gap + (gap + w) * (horizontal ? 2 : 3);
  const base = await readFile(
    join(
      import.meta.dirname,
      "../../../docs/piano-v2/fonts/source-serif-4.woff2",
    ),
  );
  const text = await readFile(
    join(import.meta.dirname, "../../../docs/piano-v2/fonts/sans.woff2"),
  );
  const target = await browser.newPage({
    viewport: { width: size, height: 2000 },
  });
  const blocks = [];
  for (const mode of modes) {
    for (const [i, [, name]] of entries.entries()) {
      const src = (await readFile(path(letters[i], device, mode))).toString(
        "base64",
      );
      blocks.push(
        `<article style="order:${horizontal ? i * 2 + modes.indexOf(mode) : 0}"><h2><i>${letters[i].toUpperCase()}</i> ${name}<span>${mode === "analyse" ? "Analyse" : "Contemplation"}</span></h2><img width="${w}" height="${h}" alt="" src="data:image/webp;base64,${src}"></article>`,
      );
    }
  }
  await target.setContent(`<style>
    @font-face{font-family:Source;src:url(data:font/woff2;base64,${base.toString("base64")})}
    @font-face{font-family:Geist;src:url(data:font/woff2;base64,${text.toString("base64")})}
    *{margin:0;box-sizing:border-box}
    body{background:#e8dfd1;color:#251911}
    main{padding:${gap}px}
    header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:12px}
    h1{font:550 32px Source;letter-spacing:-.7px} p{font:500 17px Geist;color:#725241}
    section{display:grid;grid-template-columns:repeat(${horizontal ? 2 : 3},1fr);gap:${gap}px}
    article{background:#fffaf0;border-radius:6px;overflow:hidden}
    h2{display:flex;align-items:center;font:550 21px Source;padding:9px 14px;border-bottom:1px solid #d3c4ad}
    i{color:#94342e;font:600 19px Source;margin-right:10px}span{font:550 14px Geist;margin-left:auto;color:#79402c}
    img{display:block}
    footer{margin-top:14px;font:470 14px Geist;color:#574538}
  </style><main><header><h1>Inside the Piano · Répertoire</h1><p>${title} · ${width} × ${height} · V2.16-A</p></header>
   <section>${blocks.join("")}</section>
   <footer>Chopin, Prélude en mi mineur, op. 28 nº 4 · En analyse, passage 16 à 18 et geste isolé du do central · Étude sans son</footer></main>`);
  await target.evaluate(() => document.fonts.ready);
  await target.locator("main").screenshot({
    type: "jpeg",
    quality: 86,
    path: join(output, `${device === "bureau" ? "ordinateur" : device}.jpg`),
  });
  await target.close();
}
try {
  browser = await launch();
  for (const screen of screens) {
    await capture(...screen);
    await board(...screen);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
}
