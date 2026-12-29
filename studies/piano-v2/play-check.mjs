import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const { server, origin } = await preview();
try {
  for (const n of [
    21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75,
    78, 81, 84, 87, 90, 93, 96, 99, 102, 105, 108,
  ]) {
    const res = await fetch(`${origin}/jouer/${n}.m4a`);
    assert.equal(res.status, 200);
    await res.arrayBuffer();
  }
  for (const path of ["21.flac", "22.m4a", "prises.json"])
    assert.equal((await fetch(`${origin}/jouer/${path}`)).status, 404);
  const browser = await launch();
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1366, height: 880 },
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: mobile ? "reduce" : "no-preference",
      });
      const errors = [],
        audio = [];
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      page.on("request", (r) => {
        if (r.url().endsWith(".m4a")) audio.push(r.url());
      });
      page.setDefaultTimeout(12000);
      await page.addInitScript(() => {
        window.fades = [];
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (frames, options) {
          if (this.matches(".lab > main")) window.fades.push(options.duration);
          return animate.call(this, frames, options);
        };
        const orig = AudioBufferSourceNode.prototype.start;
        window.attacks = 0;
        AudioBufferSourceNode.prototype.start = function (...args) {
          window.attacks++;
          return orig.apply(this, args);
        };
        const make = AudioContext.prototype.createGain;
        AudioContext.prototype.createGain = function () {
          const g = make.call(this);
          if (window.parent !== window) window.parent.testContext = this;
          return g;
        };
      });
      const nav = (name) =>
        page
          .getByRole("navigation", { name: "Modes" })
          .getByRole("button", { name, exact: true })
          .click();
      await page.goto(
        origin +
          (mobile ? "/?mode=jouer" : "/?mode=comprendre&visite=premiere"),
      );
      if (!mobile) await nav("Jouer");
      const f = page.frameLocator("iframe");
      const el = (id) => f.locator(`#${id}`);
      const shot = async (label) => {
        await page.waitForTimeout(500);
        await page.screenshot({
          path: fileURLToPath(
            new URL(
              `${["clavier", "paysage"].includes(label) ? "review/v2142" : "../../build/revue2142"}/${label}.jpg`,
              import.meta.url,
            ),
          ),
          quality: 79,
        });
      };
      await f.locator("canvas").waitFor();
      assert.equal(
        await page
          .locator("iframe")
          .evaluate((el) => getComputedStyle(el).transitionDuration),
        mobile ? "0s" : "0.18s",
      );
      if (!mobile) {
        await nav("Comprendre");
        await page.locator(".lab[data-welcome=true]").waitFor();
        assert.equal(await page.locator("[data-lesson]").count(), 5);
        assert.deepEqual(await page.evaluate(() => window.fades), [180]);
        await nav("Jouer");
        await f.locator("canvas").waitFor();
      }
      await shot(mobile ? "mobile" : "clavier");
      const menu = page.getByRole("button", { name: "Options et aide" });
      await menu.click();
      await f.locator("#settings:popover-open").waitFor();
      await page.keyboard.press("Escape");
      await f.locator("#settings").waitFor({ state: "hidden" });
      await page.locator('.mast [aria-label="Plein écran"]').click();
      await f.locator("body.wide").waitFor({ state: "attached" });
      await el("full").click();
      await f.locator("body:not(.wide)").waitFor();
      assert.equal(audio.length, 0);
      assert.equal(await f.locator("#board button").count(), 88);
      assert.equal(await f.locator("#codec,[data-ref]").count(), 0);
      assert.match(page.url(), /mode=jouer/);
      const context = await page.context().newCDPSession(page);
      if (!mobile) {
        await context.send("Network.enable");
        await context.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 80,
          downloadThroughput: 250000,
          uploadThroughput: 125000,
        });
      }
      const start = performance.now();
      await page.locator(".play-sound").click();
      await page.locator(".play-sound[aria-pressed=true]").waitFor();
      console.log(
        "ready",
        mobile,
        Math.round(performance.now() - start),
        audio,
      );
      assert.equal(audio.length, 1);
      const count = () => el("sound").evaluate(() => window.attacks);
      assert.equal(await count(), 0);
      if (!mobile) await el("keyboard").click();
      const key = (n) => f.locator(`[data-midi="${n}"]`);
      const press = async (n) => (mobile ? key(n).tap() : key(n).click());
      await el("latch").check();
      await press(60);
      await el("pedal").click();
      await press(62);
      await page.waitForTimeout(1800);
      assert.equal(await count(), 2);
      for (const id of ["d", "e", "c"]) {
        await el(id).click();
        if (mobile)
          assert.equal(
            await f.locator("body").getAttribute("data-moving"),
            null,
          );
        else
          assert.equal(
            await f.locator("body").getAttribute("data-moving"),
            "true",
          );
        await page.waitForTimeout(450);
        assert.equal(await f.locator("#board [aria-pressed=true]").count(), 2);
        assert.equal(await el("pedal").getAttribute("aria-pressed"), "true");
        assert.equal(await count(), 2);
        if (!mobile && id === "d") await shot("mecanique");
        if (!mobile && id === "e") await shot("piano");
      }
      await el("stop").click();
      await el("latch").uncheck();
      await key(60).focus();
      await page.keyboard.press("Space");
      await page.waitForTimeout(35);
      assert.equal(await count(), 3);
      if (!mobile) {
        await press(65);
        await f.getByText(/Note prête/).waitFor();
        assert.equal(await count(), 3);
        await press(65);
        await page.waitForTimeout(35);
        assert.equal(await count(), 4);
        await page.getByRole("button", { name: "Options et aide" }).click();
        await el("layout").selectOption("AZERTY");
        await page.keyboard.press("Escape");
        await page.keyboard.down("a");
        assert.equal(await f.locator("#board [aria-pressed=true]").count(), 1);
        await page.keyboard.up("a");
        assert.equal(await f.locator("#board [aria-pressed=true]").count(), 0);
        await page.keyboard.down("Shift");
        await page.keyboard.down("a");
        assert.equal(await el("pedal").getAttribute("aria-pressed"), "true");
        await page.locator(".mast [aria-current=page]").focus();
        await page.keyboard.up("a");
        await page.keyboard.up("Shift");
        assert.equal(await f.locator("#board [aria-pressed=true]").count(), 0);
        assert.equal(await el("pedal").getAttribute("aria-pressed"), "false");
      }
      await el("pedal").click();
      await press(60);
      if (mobile) {
        await page.setViewportSize({ width: 844, height: 390 });
        await shot("paysage");
      }
      await nav("Observer");
      await page.waitForTimeout(300);
      assert.equal(await page.locator("iframe").count(), 0);
      assert.deepEqual(
        await page.evaluate(() => window.fades),
        mobile ? [] : [180, 180],
      );
      assert.equal(
        await page.evaluate(() => window.testContext?.state),
        "closed",
      );
      await nav("Anatomie");
      await nav("Comprendre");
      await nav("Jouer");
      await f.locator("canvas").waitFor();
      assert.equal(await el("sound").getAttribute("aria-pressed"), "false");
      await page.route("**/*.m4a", (r) => r.abort());
      await page.locator(".play-sound").click();
      await f.getByText(/Son indisponible/).waitFor();
      await el("latch").check();
      if (!mobile) await el("keyboard").click();
      await press(60);
      assert.equal(await key(60).getAttribute("aria-pressed"), "true");
      assert.deepEqual(errors, []);
      console.log("OK", mobile);
      if (!mobile) {
        await context.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
        });
        await page.goto(
          `${origin}/?mode=comprendre&parcours=apres&etape=etouffoir&phase=tenue&son=0`,
        );
        await page.waitForSelector(".lab[data-ready=true]");
        const before = new URL(page.url()).searchParams;
        await nav("Jouer");
        await page.waitForSelector('.lab[data-mode="jouer"][data-ready=true]');
        await nav("Comprendre");
        await page.waitForSelector(
          '.lab[data-mode="comprendre"][data-ready=true]',
        );
        for (const name of ["parcours", "etape", "phase", "son"])
          assert.equal(
            new URL(page.url()).searchParams.get(name),
            before.get(name),
            name,
          );
        console.log("Retour au parcours OK");
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
