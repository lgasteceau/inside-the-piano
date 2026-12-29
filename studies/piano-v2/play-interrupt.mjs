import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";

// Hold the actual local requests just before fetch. Aborts, resumption and
// the eventual decoding of authorised samples all go through the real engine.
function instrument() {
  if (window === top) {
    window.stats = { opened: 0, closed: 0, requests: 0, aborts: 0, starts: [] };
    return;
  }
  const stats = parent.stats;
  const request = window.fetch;
  window.pause = () => {
    window.gate = Promise.withResolvers();
  };
  window.pause();
  window.fetch = async (url, options) => {
    if (String(url).endsWith(".m4a")) {
      stats.requests++;
      const signal = options.signal;
      await Promise.race([
        window.gate.promise,
        new Promise((_, reject) => {
          signal.addEventListener(
            "abort",
            () => {
              stats.aborts++;
              reject(signal.reason);
            },
            { once: true },
          );
        }),
      ]);
    }
    return request(url, options);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at, ...args) {
    stats.starts.push(at);
    return start.call(this, at, ...args);
  };
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args);
      stats.opened++;
    }
    close() {
      const p = super.close();
      if (this.state === "closed") stats.closed++;
      return p;
    }
  };
}

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 880 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.addInitScript(instrument);
  await page.goto(`${origin}/?mode=jouer`);
  const f = page.frameLocator("iframe");
  const sound = page.locator(".play-sound");
  const board = f.locator("#board");
  const read = () => page.evaluate(() => window.stats);
  const ready = (n) =>
    page.waitForFunction((n) => window.stats.requests >= n, n);
  const unpause = () => board.evaluate(() => window.gate.resolve());
  const tap = () => (mobile ? sound.tap() : sound.click());
  await tap();
  await ready(1);
  assert.equal(await sound.getAttribute("aria-label"), "Annuler");
  await tap();
  assert.deepEqual(await read(), {
    requests: 1,
    aborts: 1,
    starts: [],
    opened: 1,
    closed: 1,
  });

  await tap();
  await ready(2);
  const chord = [60, 64, 67];
  const cdp = await page.context().newCDPSession(page);
  if (mobile) {
    const touchPoints = [];
    for (const n of chord) {
      const box = await f.locator(`[data-midi="${n}"]`).boundingBox();
      touchPoints.push({
        id: n,
        x: box.x + box.width / 2,
        y: box.y + box.height * 0.85,
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints,
    });
  } else {
    await f.locator("#latch").check();
    await board.evaluate((target, notes) => {
      for (const n of notes) target.querySelector(`[data-midi="${n}"]`).click();
    }, chord);
  }
  await ready(3);
  await page.waitForTimeout(250);
  assert.equal(await f.locator("#board [aria-pressed=true]").count(), 3);
  assert.match(await f.locator("#audio-state").textContent(), /accord · 0\/3/);
  await page.screenshot({
    path: fileURLToPath(
      new URL(
        `../../build/revue2142/${mobile ? "chargement-mobile" : "chargement"}.jpg`,
        import.meta.url,
      ),
    ),
    quality: 75,
  });
  await unpause();
  await page.waitForFunction(() => window.stats.starts.length === 3);
  assert.equal(new Set((await read()).starts).size, 1);
  if (mobile)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
  else await f.locator("#latch").uncheck();
  assert.equal(await f.locator("#board [aria-pressed=true]").count(), 0);

  // Cancel a chord with two requests in flight, then leave while retrying it.
  const cold = async () => {
    const first = (await read()).requests;
    await board.evaluate((target) => {
      window.pause();
      const latch = document.getElementById("latch");
      if (!latch.checked) latch.click();
      for (const n of [48, 52, 55, 59])
        target.querySelector(`[data-midi="${n}"]`).click();
    });
    await ready(first + 2);
  };
  await cold();
  await f.locator("#stop").click();
  await unpause();
  await page.waitForTimeout(150);
  assert.equal((await read()).aborts, 3);
  assert.equal((await read()).starts.length, 3);
  assert.equal(await f.locator("#board [aria-pressed=true]").count(), 0);

  // A missing root must not block a playable neighbour or poison a retry.
  await page.route("**/jouer/69.m4a", (route) => route.abort(), { times: 1 });
  await board.evaluate((target) => {
    target.querySelector('[data-midi="60"]').click();
    target.querySelector('[data-midi="69"]').click();
  });
  await f.getByText(/Note indisponible/).waitFor();
  assert.equal((await read()).starts.length, 4);
  await f.locator("#stop").click();
  await f.locator('[data-midi="69"]').evaluate((key) => key.click());
  await page.waitForFunction(() => window.stats.starts.length === 5);
  await f.locator("#stop").click();
  await cold();
  await f.locator("#pedal").click();
  await page.locator(".mast nav").getByText("Comprendre").click();
  await page.waitForTimeout(200);
  const result = await read();
  assert.equal(result.closed, 2);
  assert.equal(result.aborts, 5);
  assert.equal(result.starts.length, 5);
  assert.deepEqual(errors, []);
  console.log(mobile ? "mobile" : "desktop", result);
  await page.close();
}

const { server, origin } = await preview();
try {
  const browser = await launch();
  try {
    for (const mobile of [false, true]) await check(browser, mobile);
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
