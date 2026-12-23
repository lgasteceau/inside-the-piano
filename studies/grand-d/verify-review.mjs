import assert from "node:assert/strict";
import { destination, home, launch, save } from "./browser.mjs";

// No screenshot or photo buffer is persisted. Keep only the status and the
// size supplied to the browser. The third-party originals remain external.
const dir = await destination(),
  browser = await launch();
const errors = [],
  checks = [],
  requests = new Set();
const films = process.env.GRAND_FILMS === "1";
const root = `${home}review/`;
const devices = [
  [1440, 900],
  [1024, 768],
  [390, 844],
  [320, 640],
  [844, 390],
];
function listen(p) {
  p.on("pageerror", (err) => errors.push(String(err)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  p.on("response", (r) => {
    const u = r.url();
    if (!u.startsWith(home) && !u.startsWith("data:")) {
      if (
        !/^https:\/\/toyo-piano\.com\/wp-content\/uploads\/30[0245678]\.jpg$/.test(
          u,
        )
      )
        errors.push(u);
      requests.add(u);
    }
    if (r.status() >= 400) errors.push([u, r.status()]);
  });
  p.setDefaultTimeout(15500);
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    locale: "fr-FR",
  });
  listen(page);
  for (const [doc, total] of [
    ["comparaison", 35],
    ["planche", 7],
  ]) {
    const photo = doc === "planche";
    await page.goto(`${root}${doc}.html`);
    assert.equal(await page.locator("#view option").count(), total);
    const report = { doc, rows: [] };
    for (let index = 0; index < total; index++) {
      const [view] = await page.locator("#view").selectOption({ index });
      const data = await page.evaluate(async (photo) => {
        await document.fonts.ready;
        const get = (id) => document.getElementById(id);
        const read = async () =>
          Promise.all(
            Array.from(document.images, async (i) => {
              await i.decode();
              return [i.naturalWidth, i.naturalHeight];
            }),
          );
        const images = await read();
        const visible = (id) => get(id).getBoundingClientRect().width > 0;
        const marks = get("marks");
        let num;
        if (photo) {
          if (!marks.checked) marks.click();
          num = document.querySelectorAll("#a circle").length;
          if (num === 0 || num !== document.querySelectorAll("#b path").length)
            throw Error("Missing marks");
          get("environment").click();
          await read();
          if (!get("render").src.includes("/studio-"))
            throw Error("Studio link");
          get("environment").click();
          await read();
        }
        if (visible("timeline") === photo || visible("markControl") !== photo)
          throw Error("Control");
        const layouts = [];
        for (const mode of ["paire", "rideau", "fondu"]) {
          document.querySelector(`#mode button[value="${mode}"]`).click();
          const a = get("reference").getBoundingClientRect(),
            b = get("render").getBoundingClientRect();
          if (
            !a.width ||
            Math.abs(a.width - b.width) > 0.05 ||
            Math.abs(a.height - b.height) > 0.05
          )
            throw Error("Canvas sizes");
          if (mode !== "paire" && (a.x !== b.x || a.y !== b.y))
            throw Error("Different image locations");
          if (mode === "paire" && a.right > b.left)
            throw Error("Overlapping pair");
          if (
            Math.abs(a.width / a.height - images[0][0] / images[0][1]) > 0.002
          )
            throw Error("Stretched image");
          const slide = get("position");
          slide.value = "38";
          slide.dispatchEvent(new Event("input"));
          layouts.push([
            mode,
            a.width,
            a.height,
            getComputedStyle(get("a")).clipPath,
          ]);
        }
        return {
          images,
          num,
          layouts,
          href: get("demo").href,
          timeline: photo ? null : get("timeline").href,
        };
      }, photo);
      assert.deepEqual(data.images[0], data.images[1]);
      if (photo) assert.deepEqual(data.images[0], [1000, 750]);
      assert(data.href.startsWith(home));
      assert(data.layouts[1][3].includes("62%"));
      report.rows.push({ view, ...data });
    }
    checks.push(report);
    if (!photo) assert.equal(requests.size, 0);
    console.log(doc, total);
  }
  assert.equal(requests.size, 7);
  if (films) {
    await page.goto(`${root}films.html`);
    const choices = await page.locator("#list button").count();
    assert.equal(choices, 5);
    for (let i = 0; i < choices; i++) {
      await page.locator("#list button").nth(i).click();
      await page.waitForFunction(
        () => document.querySelector("video").currentTime > 0.08,
      );
      const proof = await page.evaluate(async () => {
        const v = document.querySelector("video");
        v.pause();
        const target = v.duration * 0.71;
        const seek = new Promise((resolve) =>
          v.addEventListener("seeked", resolve, { once: true }),
        );
        v.currentTime = target;
        await seek;
        return {
          url: v.src,
          seconds: v.duration,
          w: v.videoWidth,
          h: v.videoHeight,
          position: v.currentTime,
          ready: v.readyState,
        };
      });
      const part = await page.request.get(proof.url, {
        headers: { Range: "bytes=0-63" },
      });
      assert.equal(part.status(), 206);
      assert.equal((await part.body()).length, 64);
      assert(proof.w >= 1728 && proof.h >= 720 && proof.position > 1);
      checks.push(proof);
      console.log(proof.url, proof.seconds);
    }
    assert.equal(await page.locator("#timing tbody tr").count(), 10);
    assert.equal(await page.locator("#shimmer tbody tr").count(), 11);
    await page.evaluate(() =>
      Promise.all(Array.from(document.images, (i) => i.decode())),
    );
    for (const name of ["volume", "detail", "salle"]) {
      const result = await page.request.head(`${root}${name}.jpg`);
      assert(result.ok());
    }
  }
  await page.close();
  for (const [width, height] of devices) {
    const p = await browser.newPage({
      viewport: { width, height },
      locale: "fr-FR",
      hasTouch: width < 1200,
      isMobile: width < 1200,
    });
    listen(p);
    for (const name of [
      "planche",
      "comparaison",
      ...(films ? ["films"] : []),
    ]) {
      const movie = name === "films";
      await p.goto(`${root}${name}.html`);
      for (const mode of movie ? ["video"] : ["paire", "rideau", "fondu"]) {
        if (!movie) await p.locator(`#mode button[value="${mode}"]`).click();
        const stats = await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(Array.from(document.images, (i) => i.decode()));
          const x = innerWidth;
          const elements = Array.from(
            document.querySelectorAll(
              "button,select,header a,figure,video,.readout,.image",
            ),
          );
          const bad = elements
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width > 0 && (r.left < -1 || r.right > x + 1);
            })
            .map((b) => b.outerHTML.slice(0, 70));
          return { overflow: document.documentElement.scrollWidth - x, bad };
        });
        checks.push({ width, height, mode, name, stats });
        if (stats.overflow > 1 || stats.bad.length) errors.push(checks.at(-1));
      }
      if (!movie) {
        await p.locator("#next").click();
        await p.locator("#previous").click();
        assert.equal(
          await p.locator("#view").evaluate((s) => s.selectedIndex),
          0,
        );
      }
    }
    await p.close();
  }
  // Simulate an absent or unavailable network without caching the photograph.
  const offline = await browser.newPage();
  await offline.route("https://toyo-piano.com/**", (r) => r.abort());
  await offline.goto(`${root}planche.html?mode=rideau`);
  await offline.locator(".unavailable").waitFor();
  assert(await offline.locator("#render").isVisible());
  assert(await offline.locator("button[value=rideau]").isDisabled());
  await offline.close();
  checks.push({ offlineFallback: true });
  assert.deepEqual(errors, []);
  console.log(
    "5 viewports, original hosts, offline fallback, framing and controls verified",
  );
} finally {
  await save(dir, "review.json", { checks, errors, requests: [...requests] });
  await browser.close();
}
