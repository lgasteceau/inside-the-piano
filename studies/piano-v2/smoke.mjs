import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { meters } from "../grand-key/sound-probe.mjs";
import { digest, manifestName } from "./artifact.mjs";
import release from "./release.json" with { type: "json" };
import { preview } from "./serve.mjs";

const { server, manifest, origin } = await preview();
const gesture = "/audio/salamander/C4.mp3";
const reference = "/audio/salamander/C3.mp3";
const credits = [
  "/audio/salamander/credits.txt",
  "/credits/Geist-OFL.txt",
  "/credits/lucide.txt",
  "/credits/sourceserif4-OFL.txt",
  "/credits/tone.txt",
];
async function request(path, status = 200, options = {}) {
  const response = await fetch(origin + path, options);
  assert.equal(response.status, status, path);
  assert.match(response.headers.get("x-robots-tag"), /noindex/);
  return response;
}

async function verifyFiles() {
  assert.deepEqual(await (await request(`/${manifestName}`)).json(), manifest);
  const names = Object.keys(manifest.files);
  assert.deepEqual(
    names.filter((n) => n.endsWith(".mp3")),
    [reference.slice(1), gesture.slice(1)],
  );
  for (const view of [
    "closed",
    "fonte",
    "hinge",
    "keys",
    "lyre",
    "open",
    "pins",
    "strings",
    "table",
    "top",
    "touches",
  ]) {
    assert.ok(
      names.some((name) => name.startsWith(`assets/photod-${view}-`)),
      view,
    );
  }
  for (const name of names) {
    const response = await request(`/${name}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.ok(bytes.length > 0, name);
    assert.equal(digest(bytes), manifest.files[name], name);
  }
  for (const audio of [reference, gesture]) {
    const source = await readFile(
      new URL(`../../public${audio}`, import.meta.url),
    );
    assert.equal(manifest.files[audio.slice(1)], digest(source));
    const head = await request(audio, 200, { method: "HEAD" });
    assert.equal(head.headers.get("content-type"), "audio/mpeg");
    assert.equal(Number(head.headers.get("content-length")), source.length);
    const partial = await request(audio, 206, {
      headers: { Range: "bytes=0-63" },
    });
    assert.equal(
      partial.headers.get("content-range"),
      `bytes 0-63/${source.length}`,
    );
    assert.deepEqual(
      Buffer.from(await partial.arrayBuffer()),
      source.subarray(0, 64),
    );
    await request(audio, 416, {
      headers: { Range: `bytes=${source.length}-` },
    });
  }
  for (const path of [
    "/sw.js",
    "/manifest.webmanifest",
    "/review/index.html",
    "/audio/salamander/A0.mp3",
    "/audio/salamander/A5.mp3",
    "/audio/salamander/C5.mp3",
    "/package.json",
  ])
    await request(path, 404);
  const attribution = await (await request(credits[0])).text();
  assert.match(attribution, /Alexander Holm/);
  assert.match(attribution, /Yamaha C5/);
  assert.match(attribution, /C3\.mp3/);
  assert.doesNotMatch(attribution, /Nine recordings|Seul Do4/);
  assert.match(attribution, /C4\.mp3/);
  for (const name of credits.slice(1)) {
    if (name === "/credits/tone.txt") {
      const license = await readFile(
        new URL("../../node_modules/tone/LICENSE.md", import.meta.url),
      );
      assert.equal(manifest.files[name.slice(1)], digest(license));
      continue;
    }
    const sourceFile = name.endsWith("lucide.txt")
      ? "assets/lucide.txt"
      : `fonts/${name.split("/").at(-1)}`;
    const text = await readFile(
      new URL(`../../docs/piano-v2/${sourceFile}`, import.meta.url),
    );
    assert.equal(manifest.files[name.slice(1)], digest(text));
  }
  assert.match(attribution, /creativecommons.org\/licenses\/by\/3.0/);
  console.log(
    `V${release.version}`,
    manifest.id,
    names.length,
    "fichiers validés",
  );
}

const routes = {
  geste: '[data-at="frappe"]',
  apres: '[data-stop="cordes"]',
  pedale: ".do-pedal",
  registres: ".registers .drawing canvas",
  repetition: "#go",
};

async function verifyApp() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      locale: "fr-FR",
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    const errors = [];
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.url());
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    const sounds = new Set();
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        errors.push(url.origin);
        return route.abort();
      }
      if (url.pathname.endsWith(".mp3")) sounds.add(url.pathname);
      return route.continue();
    });
    await page.addInitScript(meters);
    await page.addInitScript(() => {
      window.glRequests = 0;
      const proto = HTMLCanvasElement.prototype;
      const get = proto.getContext;
      proto.getContext = function (kind, ...args) {
        if (kind.includes("webgl")) window.glRequests++;
        return get.call(this, kind, ...args);
      };
      window.scripts = () =>
        performance
          .getEntriesByType("resource")
          .filter((r) => r.name.endsWith(".js"))
          .map((r) => ({
            path: new URL(r.name).pathname,
            bytes: r.encodedBodySize,
          }));
    });
    await page.goto(origin);
    await page
      .locator('[data-mode="observer"][data-ready="true"] canvas')
      .first()
      .waitFor();
    await page.getByRole("button", { name: "Anatomie", exact: true }).click();
    await page.locator(".catalog button").first().waitFor();
    assert.equal(await page.locator(".catalog button").count(), 9);
    await page.goto(`${origin}/?mode=comprendre&visite=premiere`);
    const cards = page.locator("[data-lesson]");
    await cards.first().waitFor();
    assert.deepEqual(
      await cards.evaluateAll((els) => els.map((el) => el.dataset.lesson)),
      Object.keys(routes),
    );
    assert.equal(await page.locator("canvas").count(), 0);
    await cards.evaluateAll((els) =>
      Promise.all(els.map((el) => el.querySelector("img").decode())),
    );
    // Half the V2.7.0 gallery payload, measured on the same local server.
    const scripts = await page.evaluate(() => window.scripts());
    const bytes = scripts.reduce((total, file) => total + file.bytes, 0);
    assert.ok(
      bytes > 0 && bytes <= Math.floor(1515023 / 2),
      JSON.stringify(scripts),
    );
    assert.ok(
      scripts.every(
        (file) => !/(PianoScene|three-module|do4-runtime)/.test(file.path),
      ),
    );
    assert.equal(await page.evaluate(() => window.glRequests), 0);
    console.log("Galerie", bytes, "octets JS, aucun appel WebGL");
    await page.goto(`${origin}/?mode=comprendre&parcours=geste&diagramme=1`);
    await page.locator(".large-paper").waitFor();
    assert.equal(await page.evaluate(() => window.glRequests), 0);
    assert.deepEqual(await page.evaluate(() => window.scripts()), scripts);
    await page.goto(
      `${origin}/?mode=comprendre&parcours=repetition&diagramme=1`,
    );
    const options = page.locator(".paper-cases button");
    await options.first().waitFor();
    assert.equal(await options.count(), 3);
    for (const [i, result] of [
      "1 frappe",
      "2 frappes",
      "2 frappes",
    ].entries()) {
      await options.nth(i).press("Enter");
      await page.locator(".paper-try button").press("Enter");
      assert.ok(
        (await page.locator(".paper-try [role=status]").textContent()).includes(
          `${result} au total`,
        ),
      );
    }
    assert.equal(await page.evaluate(() => window.glRequests), 0);
    assert.equal(await page.locator("canvas").count(), 0);
    await page.locator(".brand").press("n");
    assert.equal(
      await page.locator(".lab").getAttribute("data-mode"),
      "comprendre",
    );
    console.log("Planche sans WebGL · 1/2/2 frappes et portée de N vérifiées");
    await page.goto(
      `${origin}/?mode=comprendre&parcours=repetition&comparatif=1`,
    );
    await options.nth(1).press("Enter");
    assert.equal(await page.evaluate(() => window.glRequests), 0);
    const views = page.getByRole("group", { name: "Vue de la répétition" });
    const model = views.getByRole("button", { name: "Mécanique 3D" });
    const chart = views.getByRole("button", { name: "Schéma comparatif" });
    await model.press("Enter");
    await page.locator("#go").waitFor();
    assert.equal(await page.locator("#rise").inputValue(), "45");
    assert.equal(await model.getAttribute("aria-pressed"), "true");
    assert.equal(new URL(page.url()).searchParams.has("comparatif"), false);
    await chart.press("Space");
    await options.first().waitFor();
    assert.equal(await options.nth(1).getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("canvas").count(), 0);
    assert.ok(await chart.evaluate((el) => document.activeElement === el));
    await page.locator(".repeat-paper .link").press("Enter");
    await page
      .locator('[data-ready="true"] canvas')
      .first()
      .waitFor({ state: "attached" });
    assert.equal(new URL(page.url()).searchParams.get("parcours"), "geste");
    console.log(
      "Comparatif local · clavier, reprise partielle, retour au Geste en 3D",
    );
    for (const [id, selector] of Object.entries(routes)) {
      await page.goto(`${origin}/?mode=comprendre&parcours=${id}`);
      await page.locator(`.heading .opener[data-course="${id}"]`).waitFor();
      await page.locator(selector).first().waitFor();
      await page
        .locator('[data-ready="true"] canvas')
        .first()
        .waitFor({ state: "attached" });
      assert.ok(
        (await page.title()).includes(`Préproduction V${release.version}`),
      );
      assert.equal(
        await page.locator("meta[name=robots]").getAttribute("content"),
        "noindex,nofollow",
      );
      assert.equal(new URL(page.url()).searchParams.get("parcours"), id);
      await page
        .locator(".lab > footer")
        .getByRole("button", { name: "Sources" })
        .click();
      const local = await page
        .locator('dialog[open] a[href^="/"]')
        .evaluateAll((els) => els.map((el) => el.pathname).sort());
      assert.deepEqual(local, credits);
      const text = await page.locator("dialog[open]").textContent();
      assert.match(text, /t = 0/);
      const evidence = {
        geste: "Calculé",
        apres: "Propagation schématique",
        pedale: "464 ms",
        registres: "plan publié",
        repetition: "modèle qualitatif",
      };
      assert.ok(text.includes(evidence[id]), id);
      await page.keyboard.press("Escape");
      assert.equal(sounds.size, 0, "Chargement audio sans geste");
      assert.ok(await page.evaluate(() => window.glRequests > 0));
      assert.equal(
        await page.evaluate(() =>
          window.scripts().some((f) => f.path.includes("/do4-runtime-")),
        ),
        false,
      );
      console.log(id, "OK");
    }
    await page.goto(`${origin}/?mode=comprendre&parcours=pedale`);
    await page.locator(".do-key").waitFor();
    await page.evaluate(() => window.mix.arm(1));
    await page.locator(".do-key").press("Enter");
    await page.waitForFunction(() =>
      window.mix.samples.some((s) => s.peak > 0.0005),
    );
    assert.deepEqual([...sounds], [gesture]);
    assert.ok(
      await page.evaluate(() =>
        window.scripts().some((f) => f.path.includes("/do4-runtime-")),
      ),
    );
    assert.deepEqual(await page.evaluate(() => window.mix.faults), []);
    await page.locator(".do-key").press("Enter");
    assert.deepEqual(errors, []);
    console.log("Do4 · attaque et signal vérifiés");
    // Inject the expected network failure on a separate page so the main
    // console and HTTP checks stay strict.
    const retry = await context.newPage();
    retry.setDefaultTimeout(60000);
    await retry.route("**/PianoScene-*.js", (route) => route.abort(), {
      times: 1,
    });
    await retry.goto(`${origin}/?mode=comprendre&parcours=geste`);
    await retry.getByRole("button", { name: "Réessayer" }).click();
    await retry.locator('[data-ready="true"] canvas').first().waitFor();
    assert.equal(new URL(retry.url()).searchParams.get("parcours"), "geste");
    console.log("Reprise après échec de chargement OK");
  } finally {
    await browser.close();
  }
}
try {
  await verifyFiles();
  await verifyApp();
} finally {
  server.close();
}
