import assert from "node:assert/strict";
import { join } from "node:path";
import {
  destination,
  devices,
  launch,
  navigate,
  pageFor,
  save,
  settle,
} from "./browser.mjs";

const root = await destination();
const browser = await launch(),
  errors = [],
  results = {};
const layouts = (
  process.env.PIANO_LAYOUT || "desktop,tablet,mobile,small,wide"
).split(",");
const stops = [
  [42, "levee", "mute", 23, 0, "Levée de l’étouffoir"],
  [84, "echappement", "escape", 1.5, 3.15, "Échappement"],
  [86, "frappe", "strike", 0, 4.41, "Frappe"],
  [135, "tenue", "mute", 15, 4.41, "Touche maintenue"],
  [634, "etouffement", "mute", 21.23, 0, "Retour de l’étouffoir"],
];
try {
  for (const layout of layouts) {
    const device = devices[layout];
    const p = await pageFor(browser, device, errors);
    const report = { device, checks: [] };
    results[layout] = report;
    const press = async (locator) =>
      device.touch ? locator.tap() : locator.click();
    const capture = async (tag) =>
      p.screenshot({ path: join(root, `${layout}-${tag}.png`), scale: "css" });
    const menu = p.locator(".chronology .menu button");
    const time = p.locator('button[aria-label^="Mesurer"]');
    await navigate(p, "mode=comprendre&phase=repos");
    await p.evaluate(() => {
      window.msg = [];
      window.pianoVisit.clock.trace = (e) => window.msg.push(e);
    });
    for (const i of [0, 1, 2, 3, 4, 0]) {
      const [ms, slug, view, gap, lift, title] = stops[i];
      const before = await p.evaluate(() => window.pianoVisit.clock.p);
      await press(time);
      await p.locator("dialog[open]").waitFor();
      assert.equal(await menu.count(), 5);
      const metrics = await p.evaluate(() => {
        const modal = document.querySelector("dialog");
        const bar = modal.querySelector(".time-axis");
        const active = bar.querySelector("b"),
          span = bar.querySelector("i");
        const t = window.pianoVisit.clock.milliseconds;
        return {
          t,
          display: modal.querySelector(".time-numbers strong").textContent,
          ms: parseFloat(active.style.left) * 6.9,
          sound: parseFloat(span.style.left) * 6.9,
          duration: parseFloat(span.style.width) * 6.9,
          overflow: modal.scrollWidth - modal.clientWidth,
          wide: [...modal.querySelectorAll("button")]
            .filter((b) => b.scrollWidth > b.clientWidth + 1)
            .map((b) => b.textContent),
        };
      });
      assert(Math.abs(metrics.t - metrics.ms) < 0.001);
      assert(
        Math.abs(metrics.sound - 86) < 0.001 &&
          Math.abs(metrics.duration - 548.307) < 0.002,
      );
      assert.equal(metrics.overflow, 0);
      assert.deepEqual(metrics.wide, []);
      assert.equal(metrics.display, `${Math.round(metrics.t)} ms`);
      if (i === 1) {
        await capture("cotes");
        await menu.nth(4).scrollIntoViewIfNeeded();
        await capture("durees");
      }
      if (!device.touch && i === 2) {
        await menu.nth(i).focus();
        await p.keyboard.press("Enter");
      } else await press(menu.nth(i));
      await p.locator("dialog[open]").waitFor({ state: "hidden" });
      await settle(p);
      const pose = await p.evaluate(() => {
        const v = window.pianoVisit;
        const { phase, milliseconds, lifter, gap } = v.api.read();
        return {
          phase,
          milliseconds,
          lifter,
          gap,
          label: document.querySelector(".prose h2").textContent,
          readout: document.querySelector(".line-title .ms").textContent,
          detail: v.nav.detail,
          mode: v.nav.mode,
          slug: v.query().get("phase"),
          active: document.querySelector(".stops [aria-pressed=true]").dataset
            .at,
        };
      });
      assert.equal(pose.slug, slug);
      assert.equal(pose.label, title);
      assert.equal(pose.mode, "comprendre");
      assert.equal(pose.detail, view);
      assert.equal(Math.round(pose.milliseconds), ms);
      assert(
        Math.abs(pose.gap - gap) < 0.01 && Math.abs(pose.lifter - lift) < 0.01,
      );
      assert(pose.readout.startsWith(String(ms)));
      report.checks.push({ before, pose });
      if (i === 4) await capture("arrete");
      if (i === 0 && before === 0) await capture("depart");
    }
    assert.deepEqual(await p.evaluate(() => window.msg), []);
    await p.keyboard.press("PageDown");
    await settle(p);
    assert.equal(await p.evaluate(() => window.pianoVisit.clock.p), 0.21);
    await press(p.locator(".rates button:nth-child(2)"));
    await p.keyboard.down("k");
    await p.waitForFunction(() => window.pianoVisit.clock.state === "holding");
    await p.getByText("Tenue libre", { exact: true }).waitFor();
    await capture("libre");
    await p.keyboard.up("k");
    await p.waitForFunction(() => window.pianoVisit.clock.p === 1);
    await settle(p);
    const events = await p.evaluate(() => window.msg);
    assert.equal(events.filter((e) => e.type === "attack").length, 1);
    assert.equal(events.filter((e) => e.type === "release").length, 1);
    report.events = events;
    assert.equal(await p.locator(".sim-time").textContent(), "Temps simulé");
    await press(p.locator(".choices button:nth-child(2)"));
    await settle(p);
    const inset = await p.evaluate(() => {
      const el = document.querySelector(".return-view");
      const f = window.pianoVisit.api.read();
      return {
        w: el?.clientWidth ?? 0,
        draws: f.draws,
        pixels: el?.width * el?.height,
        main: f.buffer[0] * f.buffer[1],
      };
    });
    assert.equal(inset.w > 0, inset.draws > 0);
    if (inset.w) assert(inset.pixels <= inset.main * 0.24);
    report.inset = inset;
    console.log(
      layout,
      report.checks.length,
      "silent jumps and one manual note",
      inset,
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(root, "report.json", {
    browser: browser.version(),
    results,
    errors,
  });
  await browser.close();
}
