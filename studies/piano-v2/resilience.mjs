import assert from "node:assert/strict";
import { join } from "node:path";
import {
  destination,
  devices,
  home,
  launch,
  navigate,
  pageFor,
  save,
  settle,
} from "./browser.mjs";

const root = await destination();
const browser = await launch(),
  errors = [];
const report = { browser: browser.version(), errors, checks: [] };
const ok = (label) => {
  report.checks.push(label);
  console.log(label);
};
const shot = (p, name) =>
  p.screenshot({
    path: join(root, `${name}.png`),
    fullPage: true,
    scale: "css",
  });
const end = (p) =>
  p.waitForFunction(
    () => window.pianoVisit.clock.p === 1 && !window.pianoVisit.clock.live,
  );
const inspect = (p) =>
  p.evaluate(() => {
    const v = window.pianoVisit;
    return {
      fallback: v.nav.fallback,
      phase: v.clock.p,
      sounding: v.clock.sounding,
      live: v.clock.live,
      mode: v.nav.mode,
      failed: v.clock.failed,
      frame: v.api.read?.(),
      reduced: v.clock.reduced,
    };
  });
try {
  const page = await pageFor(browser, devices.desktop, errors, {
    reducedMotion: "reduce",
  });
  await navigate(page, "configuration=demonte&vue=dessus");
  const reduced = await inspect(page);
  assert(reduced.reduced);
  await page.evaluate(() => {
    const v = window.pianoVisit;
    window.sequence = [];
    v.api.rendered = () =>
      window.sequence.push({
        p: v.clock.p,
        gap: v.clock.pose.gap,
        lift: v.clock.pose.lifter,
        ms: v.clock.milliseconds,
        moving: v.api.read().moving,
      });
  });
  await page.keyboard.press("c");
  await page.locator("[data-lesson=geste]").press("Enter");
  await settle(page);
  await page.locator(".rates button:nth-child(2)").click();
  await page.locator(".play").click();
  await end(page);
  const seq = await page.evaluate(() => window.sequence);
  assert(seq.every((i) => !i.moving));
  const seated = seq.find((i) => i.p > 0.79 && i.p < 1);
  assert(seated && seated.lift === 0 && Math.round(seated.ms) === 634);
  assert(
    seq.every(
      (i) =>
        [0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, seated.p, 1].includes(i.p) ||
        (Math.abs(i.gap - 23) < 1e-6 &&
          i.lift === 0 &&
          Math.round(i.ms) === 42),
    ),
  );
  assert(seq.some((i) => i.p === 0.44));
  report.reducedFrames = seq;
  ok("Reduced motion and contact frames");
  await page.getByRole("button", { name: "Coupe", exact: true }).click();
  await settle(page);
  await page.locator('[data-at="rebond"]').click();
  await settle(page);
  const miniature = (await inspect(page)).frame;
  assert(miniature.draws > 0);
  const measureInset = () =>
    page.locator(".return-view").evaluate((canvas) => {
      const { width: w, height: h } = canvas;
      const rgba = canvas.getContext("2d").getImageData(0, 0, w, h).data;
      let opaque = 0,
        ink = 0;
      for (let i = 3; i < rgba.length; i += 4) {
        if (rgba[i]) opaque++;
        ink += rgba[i - 1];
      }
      return { opaque, ink, w, h };
    });
  const rebond = await measureInset();
  assert(
    rebond.opaque > 1600 &&
      rebond.w * rebond.h < miniature.buffer[0] * miniature.buffer[1] * 0.25,
  );
  await page.locator('[data-at="repos"]').click();
  await settle(page);
  assert.notDeepEqual(rebond, await measureInset());
  await page.locator(".inset").evaluate((el) => {
    el.hidden = true;
    el.style.display = "none";
  });
  await page.locator('[data-at="rebond"]').click();
  await settle(page);
  assert.equal((await inspect(page)).frame.draws, 0);
  await page.locator(".inset").evaluate((el) => {
    el.hidden = false;
    el.style.display = "";
  });
  report.preview = { ...rebond, draws: miniature.draws };
  await page.getByRole("button", { name: "Mécanique", exact: true }).click();
  await settle(page);
  assert((await inspect(page)).frame.draws > 0);
  ok("Cutaway updates a small preview and suspends the GPU when hidden");
  await page.evaluate(() =>
    document
      .querySelector("canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context")
      .loseContext(),
  );
  await page.waitForFunction(() => window.pianoVisit.nav.fallback);
  assert.equal((await inspect(page)).phase, 0.54);
  await page.locator('[data-at="retour"]').click();
  await page.waitForFunction(() => window.pianoVisit.clock.p === 0.79);
  await page.locator(".steps button:last-child").click();
  await page.locator(".play").click();
  await end(page);
  await shot(page, "lost");
  await page.locator(".sheet-tip").click();
  await page.getByText("Réessayer la 3D", { exact: true }).click();
  await page.waitForFunction(() => window.pianoVisit.api.read?.()?.frame > 0);
  await settle(page);
  assert.equal((await inspect(page)).phase, 1);
  await shot(page, "recovered");
  ok("WebGL context loss, same note in SVG and 3D recovery");
  await page.locator('[data-at="retour"]').click();
  await page
    .getByRole("button", {
      name: "Examiner · Levier de répétition",
      exact: true,
    })
    .waitFor();
  await page.locator('[data-at="repos"]').click();
  await page.locator(".play").click();
  await page.waitForFunction(() => window.pianoVisit.clock.sounding);
  await page.evaluate(() =>
    document
      .querySelector("canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context")
      .loseContext(),
  );
  await page.waitForFunction(() => window.pianoVisit.nav.fallback);
  await end(page);
  assert(!(await inspect(page)).sounding);
  ok("Repetition label and context loss during the sounding note");
  await page.close();

  const mobile = await pageFor(browser, devices.mobile, errors);
  await mobile.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await navigate(mobile, "", true);
  await shot(mobile, "still");
  await mobile.getByRole("button", { name: "Comprendre", exact: true }).tap();
  await mobile.locator("[data-lesson=geste]").tap();
  await mobile.locator('[data-at="echappement"]').tap();
  await mobile.locator(".cta").tap();
  await mobile.waitForFunction(() => window.pianoVisit.clock.p === 0.44);
  assert((await inspect(mobile)).sounding);
  await mobile.locator('[data-at="relachement"]').tap();
  assert(!(await inspect(mobile)).sounding);
  await mobile.locator(".rates button:nth-child(2)").tap();
  await mobile.locator(".play").tap();
  await end(mobile);
  await shot(mobile, "fallback");
  await mobile.close();
  ok("WebGL absent from startup, touch controls and clock without canvas");
  const normal = await pageFor(browser, devices.pc, errors);
  await normal.goto(`${home}?mode=comprendre&phase=37&plan=coupe`);
  await normal.waitForSelector(".lab[data-ready=true]");
  assert.equal(await normal.evaluate(() => window.pianoVisit), undefined);
  assert.equal(
    await normal.locator(".engraving").getAttribute("data-phase"),
    "echappement",
  );
  await normal.locator('[data-at="tenue"]').click();
  await normal.waitForURL(/phase=tenue/);
  await normal.reload();
  await normal.waitForSelector(".lab[data-ready=true]");
  assert.equal(
    await normal.locator(".engraving").getAttribute("data-phase"),
    "tenue",
  );
  await normal.getByRole("button", { name: "Menu et aide" }).click();
  await normal.keyboard.press("o");
  assert.equal(
    await normal.locator(".lab").getAttribute("data-mode"),
    "comprendre",
  );
  await normal.keyboard.press("Escape");
  assert.equal(await normal.locator("dialog").isVisible(), false);
  await normal.keyboard.press("o");
  await normal.waitForURL(/^(?!.*mode=comprendre).*phase=tenue/);
  await normal.close();
  ok("Legacy phase, reload, modal keyboard isolation and public URL");
  const broken = [];
  const absent = await pageFor(browser, devices.desktop, broken);
  await absent.route("**/audio/salamander/*.mp3", (r) => r.abort("failed"));
  await navigate(absent, "mode=comprendre&vitesse=reel");
  await absent.locator(".play").click();
  await end(absent);
  const missed = await inspect(absent);
  assert(missed.failed && !missed.sounding);
  await shot(absent, "audio-failed");
  await absent.unroute("**/audio/salamander/*.mp3");
  await absent.locator(".retry").click();
  await absent.waitForFunction(() => window.pianoVisit.clock.sounding);
  await end(absent);
  assert(!(await inspect(absent)).failed);
  report.inducedNetworkErrors = broken;
  assert(broken.every((e) => /failed to load resource|ERR_FAILED/i.test(e)));
  await absent.close();
  ok("Deliberately unavailable MP3s, retry after restoring local files");

  const blocked = await pageFor(browser, devices.desktop, errors);
  for (const path of [
    "review/",
    "../.env",
    "package.json",
    "registry.json",
    "assets/piano.json",
    "audio/salamander/nope.mp3",
    "%2e%2e%2f.git/config",
  ]) {
    const res = await blocked.request.get(home + path);
    assert.equal(res.status(), 403, path);
  }
  const range = await blocked.request.get(`${home}audio/salamander/C4.mp3`, {
    headers: { Range: "bytes=0-31" },
  });
  assert.equal(range.status(), 206);
  assert.equal((await range.body()).length, 32);
  const unsat = await blocked.request.get(`${home}audio/salamander/C4.mp3`, {
    headers: { Range: "bytes=987654321-" },
  });
  assert.equal(unsat.status(), 416);
  await blocked.close();
  ok("Loopback allowlist and byte ranges");
  assert.deepEqual(errors, []);
} finally {
  await save(root, "report.json", report);
  await browser.close();
}
