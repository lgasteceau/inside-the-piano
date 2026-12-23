import assert from "node:assert/strict";
import { join } from "node:path";
import {
  camera,
  desktop,
  destination,
  identical,
  launch,
  mobile,
  open,
  renderer,
  save,
  settle,
  tablet,
} from "./browser.mjs";

const dir = await destination();
const browser = await launch();
const errors = [],
  checks = [];
const read = (page) => page.evaluate(() => window.study.read());
async function layout(page) {
  const layout = await page.evaluate(() => {
    const box = (e) => e.getBoundingClientRect();
    const clipped = Array.from(
      document.querySelectorAll(
        "header button,header a.board,header select,footer button,.tools button",
      ),
    )
      .filter((e) => {
        const r = box(e);
        if (r.width === 0 || r.height === 0) return false;
        return (
          r.right > innerWidth + 0.5 ||
          r.bottom > innerHeight + 0.5 ||
          r.left < -0.5 ||
          r.top < -0.5 ||
          (e.tagName !== "SELECT" && e.scrollWidth > e.clientWidth + 1) ||
          !e.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      })
      .map((e) => e.ariaLabel || e.textContent);
    return {
      viewport: [innerWidth, innerHeight],
      overflow: [
        document.documentElement.scrollWidth - innerWidth,
        document.documentElement.scrollHeight - innerHeight,
      ],
      clipped,
      canvas: box(document.querySelector("canvas")).toJSON(),
    };
  });
  if (layout.clipped.length || layout.overflow.some((n) => n > 1))
    errors.push(layout);
  return layout;
}

async function gestures(page, touch) {
  const r = await page.locator("canvas").boundingBox();
  const x = Math.round(r.x + r.width * 0.5),
    y = Math.round(r.y + r.height * 0.5);
  const before = await camera(page);
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    async function gesture(two) {
      for (let i = 0; i < 10; i++) {
        const points = two
          ? [
              { x: x - 36 - i * 4, y, id: 0 },
              { x: x + 36 + i * 4, y, id: 1 },
            ]
          : [{ x: x + i * 6, y: y + i, id: 0 }];
        await cdp.send("Input.dispatchTouchEvent", {
          type: i ? "touchMove" : "touchStart",
          touchPoints: points,
        });
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await settle(page);
    }
    await gesture(false);
    assert.notDeepEqual((await camera(page)).position, before.position);
    await gesture(true);
    await cdp.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 96, y - 18, { steps: 10 });
    await page.mouse.up();
    await settle(page);
    assert.notDeepEqual((await camera(page)).position, before.position);
    await page.mouse.wheel(0, -180);
    await page.mouse.move(x, y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(x - 28, y + 14, { steps: 5 });
    await page.mouse.up({ button: "right" });
    await settle(page);
    assert.notDeepEqual((await camera(page)).target, before.target);
  }
  const after = await camera(page);
  assert(after.zoom > before.zoom, "Zoom must increase");
  return after;
}
try {
  for (const [name, device] of Object.entries({
    desktop,
    tablet,
    mobile,
    narrow: { width: 320, height: 568, dpr: 2, touch: true },
    landscape: { width: 844, height: 390, dpr: 2, touch: true },
    compact: { width: 1366, height: 768, dpr: 1 },
  })) {
    const page = await open(browser, device, errors);
    const click = async (locator) => {
      if (device.touch) await locator.tap();
      else await locator.click();
      await settle(page);
    };
    const button = (name) => page.getByRole("button", { name, exact: true });
    const screen = (suffix) =>
      page.screenshot({
        path: join(dir, `${name}-${suffix}.jpg`),
        type: "jpeg",
        quality: 94,
      });
    const check = { name, gpu: await renderer(page), layouts: [] };
    const first = await camera(page);
    await screen("ensemble");
    check.layouts.push(await layout(page));
    if (["desktop", "tablet", "mobile"].includes(name)) {
      const moved = await gestures(page, device.touch);
      for (const v of "CD") {
        await click(
          page
            .locator("header nav button")
            .filter({ hasText: new RegExp(`^${v}`) }),
        );
        identical(await camera(page), moved, `Camera changed on ${v}`);
      }
      await click(button("Réinitialiser la vue"));
      identical(await camera(page), first, "Reset changed the initial camera");
      await click(button("Fermer le couvercle"));
      assert.equal(
        await page.locator(".page").getAttribute("data-open"),
        "false",
      );
      await click(button("Ouvrir le couvercle"));
      await click(button("Déposer le couvercle et le pupitre"));
      assert.equal(
        await page.locator(".page").getAttribute("data-exposed"),
        "true",
      );
      await click(button("Déposer le couvercle et le pupitre"));
      await button("Rotation automatique").click();
      await page.waitForFunction(
        (p) => Math.abs(window.study.read().position[0] - p) > 0.025,
        first.position[0],
      );
      await click(button("Arrêter la rotation"));
      const idle = (await read(page)).frame;
      await page.waitForTimeout(260);
      assert.equal(
        (await read(page)).frame,
        idle,
        "A paused camera must be idle",
      );
      if (!device.touch) {
        await page.keyboard.press("r");
        await settle(page);
        identical(await camera(page), first, "Keyboard reset");
        await page.keyboard.press("ArrowRight");
        await settle(page);
        assert.notDeepEqual((await camera(page)).position, first.position);
        await page.keyboard.press("c");
        await settle(page);
        assert.equal(
          await page.locator(".page").getAttribute("data-version"),
          "C",
        );
        await page.keyboard.press("d");
        await settle(page);
        assert.equal(
          await page.locator(".page").getAttribute("data-version"),
          "D",
        );
      }
      await click(button("Réinitialiser la vue"));
      await click(button("Perspective photographique"));
      assert.notDeepEqual((await camera(page)).projection, first.projection);
      await screen("photo");
      await click(button("Perspective photographique"));
      identical(await camera(page), first, "Camera after projection change");
      const presets = page.locator("footer nav button");
      assert.equal(await presets.count(), 10);
      for (const b of await presets.all()) {
        await click(b);
        assert.equal(await b.getAttribute("aria-pressed"), "true");
        if (["Cuivre", "Cordes", "Chevilles"].includes(await b.textContent()))
          assert.equal(
            await page.locator(".page").getAttribute("data-exposed"),
            "true",
          );
      }
      await click(button("Ensemble"));
      const samples = [];
      for (let i = 0; i < 3; i++) {
        for (const v of "CD") {
          await page.keyboard.press(v.toLowerCase());
          await settle(page);
        }
        samples.push((await read(page)).memory);
      }
      assert.deepEqual(
        samples[2],
        samples[0],
        "Allocations grew over repeated switches",
      );
      check.memory = samples;
      check.extra = [];
      const menu = page.getByRole("combobox");
      const extra = await menu
        .locator("optgroup option")
        .evaluateAll((items) => items.map((o) => o.value));
      assert.equal(extra.length, 16);
      const dataset = () =>
        page.locator(".page").evaluate((e) => ({ ...e.dataset }));
      for (const id of extra) {
        await menu.selectOption(id);
        await settle(page);
        const initial = await camera(page);
        assert.equal((await dataset()).view, id);
        assert.equal((await dataset()).version, "D");
        const match = id.startsWith("gb");
        const lit = button("Salle de référence");
        assert.equal(await lit.getAttribute("aria-pressed"), String(match));
        if (match) {
          assert.equal(
            (await dataset()).open,
            String(!["gb306", "gb307", "gb308"].includes(id)),
          );
          assert.equal(
            await button("Perspective photographique").getAttribute(
              "aria-pressed",
            ),
            "true",
          );
        }
        if (
          ["gb300", "gb304", "gb307", "gb305", "nervure", "spires"].includes(id)
        ) {
          await screen(id);
          check.layouts.push(await layout(page));
          for (const v of "CD") {
            await click(
              page
                .locator("header nav button")
                .filter({ hasText: new RegExp(`^${v}`) }),
            );
            identical(initial, await camera(page), `Camera lost on ${v} ${id}`);
          }
          await click(lit);
          assert.equal(await lit.getAttribute("aria-pressed"), String(!match));
          identical(initial, await camera(page), "Lamp moved camera");
          await click(lit);
          if (id === "gb300") {
            await click(button("Fermer le couvercle"));
            assert.equal((await dataset()).open, "false");
            await click(button("Ouvrir le couvercle"));
            identical(initial, await camera(page), "Photo pose after opening");
          }
        }
        check.extra.push(id);
      }
      await click(button("Ensemble"));
      if (
        (await button("Perspective photographique").getAttribute(
          "aria-pressed",
        )) === "true"
      ) {
        await click(button("Perspective photographique"));
      }
      await click(button("Réinitialiser la vue"));
      identical(await camera(page), first, "Reset after gallery");
    }
    await click(button("Clavier"));
    await screen("clavier");
    check.layouts.push(await layout(page));
    await click(button("Sources et protocole"));
    assert.equal(await page.locator('dialog a[href^="https:"]').count(), 10);
    await screen("sources");
    assert(
      await page
        .locator("dialog")
        .evaluate((e) => e.scrollWidth === e.clientWidth),
      "Dialog overflow",
    );
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog").isVisible(), false);
    if (name === "desktop") {
      const previousErrors = errors.length;
      const supported = await page.evaluate(() => {
        const gl = document.querySelector("canvas").getContext("webgl2");
        const ext = gl.getExtension("WEBGL_lose_context");
        ext?.loseContext();
        return !!ext;
      });
      if (supported) {
        await page.getByRole("alert").waitFor();
        assert.equal(
          await page.getByRole("alert").getByRole("link").getAttribute("href"),
          "/review/planche.html",
        );
        // This is the single context loss deliberately triggered above.
        const observed = errors.splice(previousErrors);
        assert.deepEqual(observed, ["THREE.WebGLRenderer: Context Lost."]);
        check.fallback = observed;
      }
    }
    checks.push(check);
    console.log(name, check.gpu.canvas, check.memory?.[2], errors.length);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "controls.json", { checks, errors });
  await browser.close();
}
