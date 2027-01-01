import assert from "node:assert/strict";
import { launch } from "../grand/browser.mjs";
import { meters } from "../grand-key/sound-probe.mjs";
import { preview } from "./serve.mjs";
import { resolve } from "node:path";
const { server, origin } = await preview();
const browser = await launch();
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 880 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await page.addInitScript(meters, true);
    await page.addInitScript(() => {
      window.starts = [];
      window.framesSeen = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (
        when,
        offset = 0,
        ...rest
      ) {
        const result = start.call(this, when, offset, ...rest);
        const b = this.buffer,
          rate = this.playbackRate.value;
        const channels = Array.from({ length: b.numberOfChannels }, (_, i) =>
          b.getChannelData(i),
        );
        // Independent observation of the decoded threshold at playback rate.
        let i = 0;
        for (; i < 1200; i++) {
          const j = Math.floor(i * rate),
            f = i * rate - j;
          if (
            channels.some(
              (a) => Math.abs(a[j] * (1 - f) + a[j + 1] * f) >= 0.001,
            )
          )
            break;
        }
        window.starts.push({ when, offset, hit: when + i / b.sampleRate });
        return result;
      };
      document.addEventListener("DOMContentLoaded", () => {
        const el = document.querySelector("#repertoire");
        if (!el) return;
        new MutationObserver(() => {
          const { position, contacts } = el.dataset;
          if (+contacts > 0 && window.mix.context) {
            const ts = window.mix.context.getOutputTimestamp();
            window.framesSeen.push({
              t: +position,
              h: +contacts,
              time:
                ts.contextTime +
                (performance.now() - ts.performanceTime) / 1000,
            });
          }
        }).observe(el, {
          attributes: true,
          attributeFilter: ["data-position"],
        });
      });
    });
    await page.goto(origin + "/?mode=jouer");
    await page.frameLocator("iframe").locator("#free").waitFor();
    const f = page.frames().find((x) => x.url().includes("jouer.html"));
    const l = (x) => f.locator(x),
      click = (x) => l(x).click();
    const shot = async (label) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: resolve(import.meta.dirname, "review/v217", label + ".jpg"),
          quality: 84,
        });
    };
    const mode = async (x) =>
      mobile ? l("#approach").selectOption(x) : click("#" + x);
    const pos = () =>
      f.evaluate(() => +document.querySelector("#repertoire").dataset.position);
    const waitPos = (a, b) =>
      f.waitForFunction(
        ([a, b]) => {
          const t = +document.querySelector("#repertoire").dataset.position;
          return t >= a && t < b;
        },
        [a, b],
      );
    const quiet = async () => {
      await f.evaluate(() => {
        const ctx = mix.context;
        mix.arm(mix.id + 1);
        const zero = ctx.createConstantSource();
        zero.offset.value = 0;
        zero.connect(mix.contexts.at(-1).bus);
        zero.start();
        zero.stop(ctx.currentTime + 0.6);
      });
      await page.waitForTimeout(260);
      const max = await f.evaluate(() =>
        Math.max(
          ...window.mix.samples
            .filter(
              (s) =>
                s.id === mix.id &&
                s.time > window.mix.context.currentTime - 0.1,
            )
            .map((s) => s.peak),
        ),
      );
      assert.equal(max, 0);
    };
    await click("#library");
    await page.waitForTimeout(500);
    if (!mobile) await shot("programme");
    await click("[data-enter=analyse]");
    assert.match(await l(".author").innerText(), /synthétique original/);
    if (!mobile) {
      await l("[data-measure='15']").focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      assert.equal(
        await l("[aria-current=step]").getAttribute("data-measure"),
        "16",
      );
    }
    await click("#pass");
    await l("#from").selectOption("16");
    await l("#to").selectOption("16");
    await l("#loop").check();
    await click("#bounds .primary");
    await l("#rate").selectOption("0.75");
    await f.evaluate(() => window.mix.arm(1));
    await click("#run");
    const base = 30560;
    await waitPos(base + 550, base + 940);
    assert.equal(await l("#pedal").getAttribute("aria-pressed"), "true");
    assert.equal(await l("#board [aria-pressed=true]").count(), 0);
    await mode("contemplation");
    await l("#round").getByText("Tour 2").waitFor();
    await waitPos(base + 260, base + 490);
    assert.equal(await l("#board [aria-pressed=true]").count(), 5);
    await click("#run");
    await quiet();
    const paused = await pos();
    if (!mobile) await shot("contemplation");
    await mode("analyse");
    await page.waitForTimeout(510);
    assert.equal(await pos(), paused);
    assert.equal(await l("#rate").inputValue(), "0.75");
    assert.equal(await l("#round").innerText(), "Tour 2");
    await shot(mobile ? "mobile" : "analyse");
    const data = await f.evaluate(() => ({
      starts,
      framesSeen,
      signal: mix.samples.some((s) => s.peak > 0.001),
      faults: mix.faults,
      contexts: mix.contexts.length,
    }));
    assert.equal(data.contexts, 1);
    assert.deepEqual(data.faults, []);
    assert.ok(data.signal);
    assert.equal(data.starts.length, 15);
    const spreads = [],
      deltas = [];
    for (let i = 0; i < 15; i += 5) {
      const times = data.starts.slice(i, i + 5).map((x) => x.hit);
      spreads.push((Math.max(...times) - Math.min(...times)) * 1000);
      const frame = data.framesSeen.find(
        (x) => x.h === 5 && Math.abs(x.time - times[0]) < 0.1,
      );
      if (frame) deltas.push((frame.time - times[0]) * 1000);
    }
    console.log({ mobile, spreads, deltas, paused });
    assert.ok(Math.max(...spreads) < 0.05);
    assert.equal(deltas.length, 3);
    assert.ok(deltas.every((x) => Math.abs(x) < 60));
    await click("#run");
    await waitPos(paused + 100, base + 900);
    const resumed = await f.evaluate(() => starts.slice(15, 20));
    assert.equal(resumed.length, 5);
    assert.ok(resumed.every((j) => j.offset > 0));
    await l("#rate").selectOption("0.5");
    await l("#round").getByText("Tour 2").waitFor();
    await waitPos(paused + 245, base + 1350);
    assert.equal(await l("#round").innerText(), "Tour 2");
    await click("#free");
    await quiet();
    assert.equal(await l("#board [aria-pressed=true]").count(), 0);
    assert.equal(await l("#pedal").getAttribute("aria-pressed"), "false");
    assert.equal(await l("#board button").count(), 88);
    if (!mobile) await click("#keyboard");
    await l('[data-midi="60"]').focus();
    await page.keyboard.down("Space");
    assert.equal(
      await l('[data-midi="60"]').getAttribute("aria-pressed"),
      "true",
    );
    await page.keyboard.up("Space");
    await click("#library");
    await mode("programme");
    await l("#exercise").selectOption("repetitions");
    await click('[data-enter="contemplation"]');
    if (mobile) await page.setViewportSize({ width: 844, height: 390 });
    await click("#pass");
    await l("#from").selectOption("1");
    await l("#to").selectOption("1");
    await click("#bounds .primary");
    const n = await f.evaluate(() => starts.length);
    await click("#run");
    await l("#round").getByText("Fin").waitFor();
    assert.equal((await f.evaluate(() => starts.length)) - n, 12);
    await quiet();
    await click("#run");
    await waitPos(690, 1800);
    await page.locator(".play-sound").click();
    await l("body:not([data-running])").waitFor();
    await l("#sound[aria-pressed=false]").waitFor({ state: "attached" });
    await click("#free");
    assert.equal(await l("#board [aria-pressed=true]").count(), 0);
    if (!mobile) {
      await page.route("**/jouer/*.m4a", (route) => route.abort(), {
        times: 1,
      });
      await click("#library");
      await click("#run");
      await l("#play-error").waitFor();
      assert.equal(await l("body[data-running]").count(), 0);
      await click("#run");
      await waitPos(900, 2300);
      await l("body[data-running]").waitFor();
      await click("#plain");
      await page.keyboard.press("Escape");
      await l("#plain").waitFor();
      await page.locator(".mast [aria-current=page]").focus();
      await l("body:not([data-running])").waitFor();
      await quiet();
      await click("#run");
      await page
        .getByRole("navigation", { name: "Modes" })
        .getByRole("button", { name: "Observer", exact: true })
        .click();
      await page.locator("iframe").waitFor({ state: "detached" });
      assert.ok(!page.url().includes("rep-"));
    }
    assert.deepEqual(errors, []);
    console.log("OK", mobile);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
