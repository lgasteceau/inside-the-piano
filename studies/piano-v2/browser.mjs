import release from "./release.json" with { type: "json" };
import assert from "node:assert/strict";

export {
  destination,
  devices,
  identical,
  launch,
  renderer,
  save,
  stats,
} from "../grand-key/browser.mjs";
export const home = `http://127.0.0.1:${Number(process.env.PIANO_PORT || release.port)}/`;
export async function pageFor(
  browser,
  device,
  errors,
  extra = {},
  origin = home,
) {
  const { width, height, dpr = 1, touch = false } = device;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
    locale: "fr-FR",
    ...extra,
  });
  page.setDefaultTimeout(15500);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /Shader Error|GL_INVALID|feedback loop/i.test(m.text())
    )
      errors.push(m.text().slice(0, 600));
  });
  page.on("request", (r) => {
    if (
      ![origin, "data:", "blob:"].some((prefix) => r.url().startsWith(prefix))
    )
      errors.push(`External request ${r.url()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return page;
}
export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const deadline = performance.now() + 12000;
    let last = -1,
      stable = 0;
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
      const v = window.pianoVisit;
      if (v?.clock.state === "loading") {
        stable = 0;
        continue;
      }
      if (v?.nav.fallback) return;
      const frame = v?.api.read?.();
      stable =
        frame?.frame === last && last > 0 && !frame.moving ? stable + 1 : 0;
      if (stable >= 5) return;
      last = frame?.frame;
    }
    throw Error("No stable 3D frame");
  });
}
export async function navigate(
  page,
  url = "",
  fallback = false,
  origin = home,
) {
  await page.goto(`${origin}?inspect&${url}`);
  await page.waitForFunction(() => document.querySelector("[data-ready=true]"));
  const actual = await page.evaluate(() => window.pianoVisit.nav.fallback);
  assert.equal(actual, fallback, "WebGL fallback");
  await settle(page);
}
export async function camera(page) {
  return page.evaluate(() => {
    const { position, orientation, zoom, target, projection, buffer, bounds } =
      window.pianoVisit.api.read();
    return { position, orientation, zoom, target, projection, buffer, bounds };
  });
}

export async function calibrate(page, view, phase, orbit = 0) {
  await page.evaluate(
    async ({ view, phase }) => {
      const v = window.pianoVisit;
      v.calibrate(view);
      await v.go(phase);
    },
    { view, phase },
  );
  await page.waitForFunction(
    (view) =>
      window.pianoVisit.path === view &&
      window.pianoVisit.api.read().phase === window.pianoVisit.clock.p,
    view,
  );
  await settle(page);
  await page.evaluate((delta) => window.pianoVisit.api.orbit(delta), orbit);
  await settle(page);
  return camera(page);
}
