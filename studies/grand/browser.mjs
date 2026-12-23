import assert from "node:assert/strict";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

// Browser profiles are temporary and local to Playwright. These probes are
// separate from the application's regression suite and never open a real tab.
export const home = `http://127.0.0.1:${Number(process.env.GRAND_PORT || 5610)}/`;
export const desktop = { width: 1440, height: 900, dpr: 1 };
export const tablet = { width: 1024, height: 768, dpr: 1.5, touch: true };
export const mobile = { width: 390, height: 844, dpr: 2, touch: true };

export async function destination() {
  process.umask(0o077);
  const arg = process.argv[2];
  assert(arg, "Pass a new directory outside the repository");
  const parent = await realpath(dirname(resolve(arg)));
  const repo = fileURLToPath(new URL("../../", import.meta.url));
  assert(
    relative(repo, parent).startsWith(".."),
    "Store review materials outside Git",
  );
  const dir = resolve(arg);
  await mkdir(dir, { mode: 0o700 });
  return dir;
}
export async function save(dir, name, value) {
  await writeFile(join(dir, name), JSON.stringify(value, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
}
export async function launch() {
  const software = process.env.GRAND_SOFTWARE === "1";
  return chromium.launch({
    channel: "chrome",
    headless: true,
    args: software
      ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
      : process.platform === "darwin"
        ? ["--use-angle=metal"]
        : [],
  });
}
export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Wait for on-demand drawing to stop. A single animation frame may still
    // contain a preceding version, a shadow refresh or the old camera.
    let last = -1,
      stable = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      const id = window.study?.read().frame;
      stable = id === last && id !== undefined ? stable + 1 : 0;
      if (stable >= 4) return;
      last = id;
    }
    throw Error("Renderer did not become idle");
  });
}
export async function open(browser, device, errors, query = "") {
  const { width, height, dpr, touch = false } = device;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
    locale: "fr-FR",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /Shader Error|context lost|GL_INVALID|feedback loop/i.test(m.text())
    )
      errors.push(m.text().slice(0, 480));
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(home) && !r.url().startsWith("data:"))
      errors.push(`External request ${r.url()}`);
  });
  await page.goto(`${home}?inspect&${query}`);
  await page.waitForFunction(() => window.study?.read().frame > 0);
  await settle(page);
  return page;
}
export async function renderer(page) {
  return page.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: info
        ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        : "unavailable",
      gl: gl.getParameter(gl.VERSION),
      samples: gl.getParameter(gl.SAMPLES),
      canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      dpr: devicePixelRatio,
      userAgent: navigator.userAgent,
    };
  });
}
export async function camera(page) {
  return page.evaluate(() => {
    const { target, position, projection, zoom } = window.study.read();
    const canvas = document.querySelector("canvas");
    return {
      target,
      position,
      projection,
      zoom,
      buffer: [canvas.width, canvas.height],
      bounds: canvas.getBoundingClientRect().toJSON(),
    };
  });
}
export function identical(a, b, message) {
  const numeric = (x) =>
    JSON.stringify(x, (_, v) => (typeof v === "number" ? +v.toFixed(9) : v));
  assert.equal(numeric(a), numeric(b), message);
}
