import assert from "node:assert/strict";
import {
  desktop,
  destination,
  identical,
  launch,
  mobile,
  renderer,
  save,
  tablet,
} from "../grand-d/browser.mjs";

export {
  desktop,
  destination,
  identical,
  launch,
  mobile,
  renderer,
  save,
  tablet,
};
export const home = `http://127.0.0.1:${Number(process.env.KEY_PORT || 5624)}/`;
export const devices = {
  desktop,
  tablet,
  mobile,
  wide: { width: 844, height: 390, touch: true, dpr: 2 },
  pc: { width: 1366, height: 768, dpr: 1 },
  small: { width: 320, height: 568, touch: true, dpr: 2 },
};
export async function pageFor(browser, device, errors) {
  const { width, height, dpr, touch = false } = device;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
    locale: "fr-FR",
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
    if (![home, "data:", "blob:"].some((prefix) => r.url().startsWith(prefix)))
      errors.push(`External request ${r.url()}`);
  });
  return page;
}
export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    let last = -1,
      stable = 0;
    for (let i = 0; i < 100; i++) {
      await new Promise(requestAnimationFrame);
      const frame = window.keyStudy?.read?.().frame;
      stable = frame === last && frame > 0 ? stable + 1 : 0;
      if (stable >= 5) return;
      last = frame;
    }
    throw Error("No stable 3D frame");
  });
}
export async function navigate(page, url = "") {
  await page.goto(`${home}?inspect&${url}`);
  await page.waitForFunction(
    () =>
      window.keyStudy?.read?.().frame > 0 || document.querySelector(".diagram"),
  );
  assert.equal(await page.locator(".diagram").count(), 0, "WebGL missing");
  await settle(page);
}
export async function camera(page) {
  return page.evaluate(() => {
    const { position, orientation, zoom, target, projection, buffer, bounds } =
      window.keyStudy.read();
    return { position, orientation, zoom, target, projection, buffer, bounds };
  });
}
export async function switchTo(page, view, version = "K", p = 0, orbit = 0) {
  await page.evaluate(
    async ({ view, version, p }) => {
      const a = window.keyStudy;
      a.model(version === "D");
      a.change(view);
      await a.clock.seek(version === "D" ? 0 : p);
    },
    { view, version, p },
  );
  await page.waitForFunction(
    ({ view, version }) => {
      const a = window.keyStudy.read();
      return a.version === version && a.view === view;
    },
    { view, version },
  );
  await settle(page);
  await page.evaluate((theta) => window.keyStudy.orbit(theta), orbit);
  await settle(page);
  return camera(page);
}
export function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p) => sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
  return {
    n: values.length,
    min: q(0),
    median: q(0.5),
    p95: q(0.95),
    max: q(1),
    mean: sorted.reduce((a, b) => a + b, 0) / values.length,
  };
}
