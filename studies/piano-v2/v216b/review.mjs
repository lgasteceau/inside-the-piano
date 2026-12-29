// Compare the hybrid with the approved captures at the same viewport and pose.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { launch } from "../../grand/browser.mjs";
import { preview } from "./preview.mjs";

const output = join(import.meta.dirname, "review");
await mkdir(output, { recursive: true });
const screens = [
  ["bureau", 1366, 880, "Ordinateur"],
  ["mobile", 390, 844, "Téléphone"],
  ["paysage", 844, 390, "Paysage"],
];
const steps = [
  ["programme", "A", "Le programme", "Accueil du répertoire", "contemplation"],
  ["contemplation", "B", "La scène", "Contemplation", "contemplation"],
  ["analyse", "C", "La table de lecture", "Analyse", "analyse"],
];
const file = (step, format) => join(output, `${step}-${format}.webp`);
const { server, origin } = await preview();
let browser;
const errors = [];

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
  page.setDefaultTimeout(9000);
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
  const find = (s) => frame.locator(s);
  const hit = (s) => (touch ? find(s).tap() : find(s).click());
  async function shot(view) {
    const camera = view === "analyse" ? "d" : "e";
    await find(`body[data-view="${camera}"]:not([data-moving])`).waitFor();
    await find("#stage canvas").evaluate(async (el) => {
      await document.fonts.ready;
      for (let i = 0; i < 5; i++)
        await new Promise((resolve) => requestAnimationFrame(resolve));
      return el.clientWidth;
    });
    const dimensions = await find("#stage canvas").boundingBox();
    console.log(
      device,
      view,
      Math.round(dimensions.width),
      "×",
      Math.round(dimensions.height),
    );
    assert.ok(dimensions.height > 120);
    assert.equal(await find("body[data-running]").count(), 0);
    if (view === "immersion") assert.ok(dimensions.height >= height * 0.95);
    if (view === "analyse") {
      assert.equal(await find("[aria-current=step]").textContent(), "16");
      assert.equal(await find("#again").getAttribute("aria-pressed"), "true");
      assert.equal(await find("#rate").inputValue(), "0.75");
      assert.equal(await find("[data-range]").count(), 3);
    }
    const png = await page.screenshot({ type: "png", animations: "disabled" });
    await sharp(png)
      .webp({ quality: 84, effort: 5 })
      .toFile(file(view, device));
  }
  await page.goto(`${origin}/`);
  await find("#stage canvas").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot("programme");
  await hit("[data-record]");
  await find("#record[open]").waitFor();
  await shot("fiche");
  await hit("#record .icon");
  await hit("[data-enter=contemplation]");
  await shot("contemplation");
  await hit("#plain");
  await find("#reveal").waitFor();
  await shot("immersion");
  await hit("#reveal");
  if (await find("#approach").isVisible())
    await find("#approach").selectOption("analyse");
  else await hit("#analyse");
  await hit("#pass");
  await find("#from").selectOption("16");
  await find("#to").selectOption("18");
  await find("#loop").check();
  await hit("#bounds [type=submit]");
  await find("#rate").selectOption("0.75");
  await hit('[data-pose="frappe"]');
  await shot("analyse");
  await page.close();
}

async function board(device, width, height, title) {
  const landscape = device === "paysage";
  const w = device === "bureau" ? 695 : device === "mobile" ? 355 : 740;
  const h = Math.round((w * height) / width);
  const gap = device === "mobile" ? 16 : 21;
  const size = gap + (gap + w) * (landscape ? 2 : 3);
  const font = async (name) =>
    (
      await readFile(
        join(import.meta.dirname, "../../../docs/piano-v2/fonts", name),
      )
    ).toString("base64");
  const target = await browser.newPage({
    viewport: { width: size, height: 2000 },
  });
  const blocks = [];
  for (const [i, [step, letter, old, next, mode]] of steps.entries()) {
    const response = await fetch(
      `${origin}/temoin/review/${letter.toLowerCase()}-${device}-${mode}.webp`,
    );
    assert.equal(response.status, 200);
    const before = Buffer.from(await response.arrayBuffer());
    const after = await readFile(file(step, device));
    for (const [j, data] of [before, after].entries()) {
      const metadata = await sharp(data).metadata();
      assert.equal(metadata.width, width);
      assert.equal(metadata.height, height);
      blocks.push(
        `<article style="order:${landscape ? 2 * i + j : j * 3 + i}"><h2>${j ? next : old}<span>${j ? "V2.16-B" : `Témoin ${letter}`}</span></h2><img width="${w}" height="${h}" alt="" src="data:image/webp;base64,${data.toString("base64")}"></article>`,
      );
    }
  }
  await target.setContent(`<style>
    @font-face{font-family:Source;src:url(data:font/woff2;base64,${await font("source-serif-4.woff2")})}
    @font-face{font-family:Geist;src:url(data:font/woff2;base64,${await font("sans.woff2")})}
    *{margin:0;box-sizing:border-box}
    body{background:#e8dfd1;color:#251911}
    main{padding:${gap}px}
    header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:12px}
    h1{font:550 32px Source;letter-spacing:-.7px} p{font:500 17px Geist;color:#725241}
    section{display:grid;grid-template-columns:repeat(${landscape ? 2 : 3},1fr);gap:${gap}px}
    article{background:#fffaf0;border-radius:6px;overflow:hidden}
    h2{display:flex;align-items:center;font:550 21px Source;padding:9px 14px;border-bottom:1px solid #d3c4ad}
    span{font:620 14px Geist;margin-left:auto;color:#79402c}
    article:nth-child(even) span{color:#912c28}
    img{display:block}
    footer{margin-top:14px;font:470 14px Geist;color:#574538}
  </style><main><header><h1>Inside the Piano · Répertoire hybride</h1><p>${title} · ${width} × ${height}</p></header>
   <section>${blocks.join("")}</section>
   <footer>Chopin, Prélude en mi mineur, op. 28 nº 4 · Analyse sur la mesure 16, boucle 16–18 à 0,75× · Geste indépendant · Étude sans son</footer></main>`);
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
