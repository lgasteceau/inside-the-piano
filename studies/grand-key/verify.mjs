import assert from "node:assert/strict";
import { join } from "node:path";
import {
  camera,
  destination,
  devices,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

const layouts = (
  process.env.KEY_LAYOUTS || "desktop,pc,tablet,mobile,wide,small"
).split(",");
const browser = await launch(),
  dir = await destination();
const errors = [],
  checks = [];

const state = (p) => p.evaluate(() => window.keyStudy.read());
const active = async (p, id) =>
  p.waitForFunction((id) => window.keyStudy?.read?.().view === id, id);
const condition = async (p, run) =>
  p.waitForFunction(run, null, { timeout: 8500 });
function check(label, name, data = true) {
  checks.push({ label, name, data });
  console.log(label, name);
}
async function layout(page, label, view) {
  const dims = await page.evaluate(() => {
    const rect = (el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x, y, width, height };
    };
    const boxes = [
      ...document.querySelectorAll(
        "header button,nav button,nav label,.tools button,footer button",
      ),
    ].map((b) => ({ ...rect(b), text: b.textContent || b.ariaLabel }));
    const pins = [...document.querySelectorAll(".pins button span")]
      .filter((el) => getComputedStyle(el).visibility === "visible")
      .map((b) => ({ ...rect(b), text: b.textContent }));
    const overlap = [];
    for (const [i, a] of boxes.entries())
      for (const b of boxes.slice(0, i)) {
        if (
          a.width &&
          b.width &&
          Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 2 &&
          Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 2
        )
          overlap.push([a.text, b.text]);
      }
    return {
      screen: [innerWidth, innerHeight],
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      nav: rect(document.querySelector("nav")),
      stage: rect(document.querySelector(".stage")),
      footer: rect(document.querySelector("footer")),
      horizontal: [...document.querySelectorAll("nav,header,aside,footer")]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName),
      overflow: boxes.filter(
        (b) =>
          b.width &&
          (b.x < -1.5 ||
            b.x + b.width > innerWidth + 1.5 ||
            b.y < 0 ||
            b.y + b.height > innerHeight + 1.5),
      ),
      pins,
      overlap,
    };
  });
  assert.equal(dims.width, dims.screen[0], `${label} ${view}`);
  assert.ok(dims.height <= dims.screen[1] + 1, `Page overflow ${label}`);
  assert.deepEqual(dims.horizontal, [], `Clipping ${label} ${view}`);
  assert.deepEqual(dims.overlap, [], `Control overlap ${label} ${view}`);
  assert.deepEqual(dims.overflow, [], `Overflow ${label} ${view}`);
  for (const pin of dims.pins) {
    assert.ok(
      pin.x >= 0 && pin.x + pin.width <= dims.screen[0] + 1,
      label + pin.text,
    );
    assert.ok(
      pin.y >= dims.stage.y - 4 &&
        pin.y + pin.height <= dims.stage.y + dims.stage.height + 4,
      `Pin ${pin.text}`,
    );
  }
  return dims;
}
async function touch(page, fn) {
  const client = await page.context().newCDPSession(page);
  const send = (type, points = []) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
    });
  try {
    await fn(send);
  } finally {
    await client.detach();
  }
}
async function exercise(label) {
  const device = devices[label],
    page = await pageFor(browser, device, errors);
  const touchInput = !!device.touch;
  const get = (name) => page.getByRole("button", { name, exact: true });
  const press = async (locator) => {
    if (touchInput) await locator.tap();
    else await locator.click();
  };
  const box = async (l) => {
    const b = await l.boundingBox();
    assert.ok(b);
    return b;
  };
  const shot = async (name) =>
    page.screenshot({
      path: join(dir, `${label}-${name}.png`),
      scale: "css",
      animations: "disabled",
    });
  const pose = async () => {
    await settle(page);
    return camera(page);
  };
  const next = () => press(get("Étape suivante"));
  const events = () => page.evaluate(() => window.log.map((e) => e.type));
  try {
    await navigate(page);
    await page.evaluate(() => {
      window.log = [];
      window.keyStudy.clock.trace = (e) => window.log.push(e);
    });
    check(label, "gpu", await renderer(page));
    const base = await pose();
    const rows = [];
    rows.push(await layout(page, label, "action"));
    await shot("action");
    await press(get("Réel"));
    await press(page.locator("button.play"));
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.deepEqual(await events(), [
      "start",
      "strike",
      "attack",
      "seated",
      "release",
      "end",
    ]);
    check(label, "full-cycle");
    const mount = await box(page.locator(".stage"));
    const x = mount.x + mount.width * 0.46,
      y = mount.y + mount.height * 0.41;
    if (touchInput) {
      const hold = await box(page.locator(".hold"));
      await touch(page, async (send) => {
        await send("touchStart", [
          [hold.x + hold.width / 2, hold.y + hold.height / 2],
        ]);
        await condition(page, () => window.keyStudy.clock.state === "holding");
        assert.equal((await state(page)).lifter > 5, true);
        await send("touchEnd");
        await condition(page, () => window.keyStudy.clock.p === 1);
        await send("touchStart", [
          [hold.x + hold.width / 2, hold.y + hold.height / 2],
        ]);
        await condition(page, () => window.keyStudy.clock.state === "holding");
        await send("touchCancel");
        await condition(page, () => window.keyStudy.clock.p === 1);
        await send("touchStart", [[x, y]]);
        for (let i = 1; i <= 5; i++)
          await send("touchMove", [[x + i * 10, y - i * 3]]);
        await send("touchEnd");
        assert.notDeepEqual((await pose()).orientation, base.orientation);
        const z = await pose();
        await send("touchStart", [
          [x - 36, y],
          [x + 36, y],
        ]);
        for (let i = 1; i <= 5; i++)
          await send("touchMove", [
            [x - 36 - 5 * i, y],
            [x + 36 + 5 * i, y],
          ]);
        await send("touchEnd");
        assert.ok((await pose()).zoom > z.zoom * 1.15);
      });
      const done = await events();
      assert.equal(done.filter((v) => v === "attack").length, 3);
      assert.equal(done.filter((v) => v === "release").length, 3);
      check(label, "touch-hold-release-cancel-orbit-pinch");
    } else {
      await page.keyboard.down("k");
      await condition(page, () => window.keyStudy.clock.state === "holding");
      const s = await state(page);
      assert.ok(s.phase === 0.65 && s.sound && s.gap > 14);
      await page.keyboard.up("k");
      await condition(page, () => window.keyStudy.clock.p === 1);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 68, y - 24, { steps: 6 });
      await page.mouse.up();
      assert.notDeepEqual((await pose()).orientation, base.orientation);
      await page.mouse.wheel(0, -86);
      assert.ok((await pose()).zoom > base.zoom);
      check(label, "key-hold-release-drag-wheel");
    }
    const other = await pose();
    await press(get("Témoin D"));
    await condition(page, () => window.keyStudy.read().version === "D");
    identical(other, await pose(), "Moving to D reframed the note");
    await press(get("Do4 actif"));
    identical(other, await pose(), "Returning from D reset the camera");
    await press(get("Rétablir la vue"));
    identical(base, await pose(), "Reset camera");
    check(label, "matched-switch-and-reset");
    await press(get("Repères"));
    assert.equal(await page.locator(".pins span").count(), 0);
    await press(get("Repères"));
    await settle(page);
    await press(page.locator('[data-part="hammer"] span'));
    assert.equal(
      await page.locator('[data-part="hammer"]').getAttribute("aria-pressed"),
      "true",
    );
    await press(page.locator(".selection button").first());
    await active(page, "strike");
    await press(get("Désélectionner"));
    await press(get("Mécanique"));
    await pose();
    check(label, "part-markers-closeup");
    await page.evaluate(() => (window.log = []));
    await press(page.locator("ol button").nth(0));
    for (let i = 0; i < 3; i++) await next();
    await condition(page, () => window.keyStudy.clock.p === 0.44);
    assert.equal((await state(page)).gap < 0.0001, true);
    await press(get("Fantôme"));
    await active(page, "ghost");
    await pose();
    assert.equal((await state(page)).phase, 0.44);
    await shot("ghost");
    rows.push(await layout(page, label, "ghost"));
    await press(get("Étape précédente"));
    await condition(page, () => window.keyStudy.clock.p === 0.34);
    await page.locator("nav select").selectOption("escape");
    await active(page, "escape");
    await pose();
    assert.ok(Math.abs((await state(page)).gap - 1.35) < 0.00001);
    await shot("escape");
    rows.push(await layout(page, label, "escape"));
    assert.deepEqual(await events(), ["strike", "attack", "release"]);
    check(label, "step-forward-reverse-phase-retention");
    await page.evaluate(() => (window.log = []));
    const range = page.getByRole("slider");
    await range.focus();
    await range.press("End");
    await range.press("Home");
    await range.press("ArrowRight");
    assert.equal((await state(page)).phase, 0.001);
    await range.press("End");
    assert.deepEqual(await events(), []);
    check(label, "silent-scrub");
    await press(get("Couper le son"));
    await press(page.locator("button.play"));
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.deepEqual(await events(), ["start", "strike", "seated", "end"]);
    await press(get("Activer le son"));
    await press(get("Ralenti"));
    await press(page.locator("button.play"));
    await condition(page, () => window.keyStudy.clock.p > 0.12);
    await press(page.locator("button.play"));
    const paused = await state(page);
    assert.equal(paused.state, "paused");
    await page.waitForTimeout(110);
    assert.equal(paused.phase, (await state(page)).phase);
    await press(get("Réel"));
    await press(page.locator("button.play"));
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.equal((await events()).filter((v) => v === "attack").length, 1);
    check(label, "mute-pause-rate-resume");
    for (const name of ["Ensemble", "Clavier", "Cordes"]) {
      await press(
        page.locator("nav").getByRole("button", { name, exact: true }),
      );
      await pose();
      assert.equal((await state(page)).view, name.toLowerCase());
      rows.push(await layout(page, label, name));
    }
    await page.locator("nav select").selectOption("front");
    await active(page, "front");
    await press(page.locator("ol button").nth(5));
    await pose();
    await shot("front");
    rows.push(await layout(page, label, "front"));
    await press(page.locator("ol button").nth(0));
    await pose();
    // Click the projected C4 crown on the actual mesh without activating the label.
    const point = await page.locator('[data-part="key"]').evaluate((el) => {
      const b = el.getBoundingClientRect();
      return [b.x, b.y];
    });
    await page.evaluate(() => (window.log = []));
    if (touchInput) await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.equal((await events()).filter((v) => v === "attack").length, 1);
    check(label, "3d-white-key");
    await page.evaluate(() => (window.log = []));
    if (touchInput)
      await touch(page, async (send) => {
        await send("touchStart", [point]);
        await condition(page, () => window.keyStudy.clock.state === "holding");
        await send("touchEnd");
      });
    else {
      await page.mouse.move(...point);
      await page.mouse.down();
      await condition(page, () => window.keyStudy.clock.state === "holding");
      await page.mouse.up();
    }
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.deepEqual(await events(), [
      "start",
      "strike",
      "attack",
      "seated",
      "release",
      "end",
    ]);
    check(label, "3d-key-hold");
    await page.evaluate(() => (window.log = []));
    if (touchInput)
      await touch(page, async (send) => {
        await send("touchStart", [point]);
        await send("touchMove", [[point[0] + 34, point[1] + 13]]);
        await page.waitForTimeout(245);
        await send("touchEnd");
      });
    else {
      await page.mouse.move(...point);
      await page.mouse.down();
      await page.mouse.move(point[0] + 43, point[1], { steps: 3 });
      await page.waitForTimeout(245);
      await page.mouse.up();
    }
    await pose();
    assert.deepEqual(await events(), []);
    check(label, "drag-on-key-does-not-strike");
    await press(get("Sources et protocole"));
    assert.equal(await page.locator("dialog[open]").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    if (!touchInput) {
      await page.keyboard.press("Escape");
      await page.keyboard.press("PageDown");
      assert.equal((await state(page)).phase, 0.21);
      await page.keyboard.press("PageUp");
      assert.equal((await state(page)).phase, 0);
      await page.keyboard.press("v");
      await condition(page, () => window.keyStudy.read().version === "D");
      await page.keyboard.press("v");
      await condition(page, () => window.keyStudy.read().version === "K");
      await page.keyboard.press("t");
      await active(page, "top");
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("r");
      await page.locator("body").click({ position: { x: 4, y: 4 } });
      await page.keyboard.down("Space");
      await condition(page, () => window.keyStudy.clock.state === "holding");
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      await page.keyboard.up("Space");
      const paused = await state(page);
      assert.equal(paused.state, "paused");
      assert.equal(paused.sound, false);
      check(label, "shortcuts-and-blur");
    }
    check(label, "responsive", rows);
  } catch (e) {
    await shot("error").catch(() => {});
    console.log(
      label,
      await state(page)
        .then((z) => [z.phase, z.state, z.view, z.version])
        .catch(() => null),
    );
    throw e;
  } finally {
    await page.close();
  }
}
async function fallbacks() {
  const issues = [];
  const page = await pageFor(browser, devices.mobile, issues);
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await navigate(page, "vitesse=reel");
    await page.evaluate(() => {
      window.framesSeen = [];
      window.keyStudy.rendered = () =>
        window.framesSeen.push([
          window.keyStudy.clock.p,
          window.keyStudy.clock.seconds,
        ]);
    });
    await page.route("**/audio/salamander/C4.mp3", (r) => r.abort());
    await page.locator("button.play").tap();
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.equal(await page.locator(".alert").count(), 1);
    const reduced = await page.evaluate(() => window.framesSeen);
    assert.ok(
      reduced.every(
        ([p, s]) =>
          [0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 0.93, 1].includes(p) &&
          s === 0,
      ),
    );
    assert.ok(reduced.some(([p]) => p === 0.44));
    await page.unroute("**/audio/salamander/C4.mp3");
    await page.locator("button.play").tap();
    await condition(page, () => window.keyStudy.clock.p === 1);
    assert.equal(await page.locator(".alert").count(), 0);
    check("fallback", "audio-retry-reduced-motion", { issues });
    await page.evaluate(() =>
      document
        .querySelector("canvas")
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context")
        .loseContext(),
    );
    await page.locator(".diagram").waitFor({ state: "visible" });
    await page.locator("button.play").tap();
    await condition(page, () => window.keyStudy.clock.p === 1);
    await page.screenshot({ path: join(dir, "diagram.png"), scale: "css" });
    assert.ok(
      issues.filter(
        (e) => !/Failed to load resource|ERR_FAILED|fetch|WebGL.*lost/i.test(e),
      ).length === 0,
      issues.join(","),
    );
    check("fallback", "webgl-loss", issues);
  } finally {
    await page.close();
  }
}
try {
  for (const name of layouts) await exercise(name);
  if (!process.env.KEY_LAYOUTS || process.env.KEY_FALLBACK === "1")
    await fallbacks();
  assert.deepEqual(errors, []);
  console.log(checks.length, "checks passed");
} finally {
  await save(dir, "results.json", {
    browser: browser.version(),
    layouts,
    checks,
    errors,
  });
  await browser.close();
}
