import assert from "node:assert/strict";
import { join } from "node:path";
import {
  camera,
  destination,
  devices,
  home,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

const layouts = (
  process.env.PIANO_LAYOUT || "desktop,pc,tablet,mobile,small,wide"
).split(",");
const root = await destination();
const browser = await launch();
const errors = [],
  checks = {};
function compareFrame(left, right, label) {
  for (const k of [
    "position",
    "orientation",
    "target",
    "projection",
    "buffer",
    "zoom",
  ]) {
    const aa = [left[k]].flat(),
      bb = [right[k]].flat();
    for (const [i, n] of aa.entries())
      assert(Math.abs(n - bb[i]) < 1e-8, `${label} ${k} ${n} vs ${bb[i]}`);
  }
}
const phases = [
  "repos",
  "transmission",
  "echappement",
  "frappe",
  "rebond",
  "tenue",
  "retour",
  "relachement",
];
const names = [
  "Repos",
  "Transmission",
  "Échappement",
  "Frappe",
  "Rebond",
  "Tenue",
  "Retour partiel",
  "Relâchement",
];
const stops = [0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 1];
async function verify(layout) {
  const device = devices[layout];
  const r = { device, checks: [] };
  checks[layout] = r;
  const page = await pageFor(browser, device, errors);
  const touch = device.touch;
  let last = "Load";
  const ok = (note) => {
    r.checks.push(note);
    last = note;
  };
  const locate = (selector) => page.locator(selector);
  const click = async (where, wait = true) => {
    const el = typeof where === "string" ? locate(where) : where;
    await (touch ? el.tap() : el.click());
    if (wait) await settle(page);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const mark = async (name) =>
    page.screenshot({
      path: join(root, `${layout}-${name}.png`),
      fullPage: true,
      scale: "css",
    });
  const inspect = () =>
    page.evaluate(() => {
      const v = window.pianoVisit;
      return {
        nav: v.nav,
        rate: v.clock.rate,
        p: v.clock.p,
        sound: v.clock.sounding,
        live: v.clock.live,
        state: v.clock.state,
        phase: v.spot.id,
        step: v.index,
        pose: v.api.read?.(),
        frame: v.query(true).toString(),
      };
    });
  const getStage = async () => {
    await locate(".stage").scrollIntoViewIfNeeded();
    return locate(".stage").boundingBox();
  };
  const tab = (mode) =>
    click(page.locator("nav").getByRole("button", { name: mode }));
  const press = async (key) => {
    await page.keyboard.press(key);
    await settle(page);
  };
  const client = touch && (await page.context().newCDPSession(page));
  const send = (type, ...points) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })),
    });
  const swipe = async (x, y, dx, dy) => {
    if (touch) await send("touchStart", [x, y]);
    else {
      await page.mouse.move(x, y);
      await page.mouse.down();
    }
    for (let k = 1; k <= 8; k++) {
      const to = [x + (k * dx) / 8, y + (k * dy) / 8];
      if (touch) await send("touchMove", to);
      else await page.mouse.move(...to);
    }
    if (touch) await send("touchEnd");
    else await page.mouse.up();
    await settle(page);
  };
  const within = async () => {
    const issues = await page.evaluate(() => {
      const fail = [];
      const width = document.documentElement.clientWidth;
      if (document.body.scrollWidth > width + 1) fail.push("scroll-x");
      const anchors = [
        ...document.querySelectorAll(
          "button:not(dialog button),input[type=range],footer a",
        ),
      ];
      const line = [];
      for (const e of anchors) {
        const s = getComputedStyle(e),
          b = e.getBoundingClientRect();
        if (s.visibility === "hidden" || b.width === 0 || b.height === 0)
          continue;
        if (
          b.x < -1 ||
          b.right > width + 1 ||
          e.scrollWidth - e.clientWidth > 1
        )
          fail.push(`${e.textContent} overflow`);
        if (e.classList.contains("note-line")) {
          for (const old of line)
            if (
              Math.min(b.right, old.right) > Math.max(b.left, old.left) &&
              Math.min(b.bottom, old.bottom) > Math.max(b.top, old.top)
            )
              fail.push(`label collision ${e.textContent}`);
          line.push(b);
        }
      }
      for (const e of document.querySelectorAll(
        ".engraving:not([data-mini=true]) text",
      )) {
        const a = e.ownerSVGElement.getBoundingClientRect(),
          b = e.getBoundingClientRect();
        if (b.right > a.right + 1 || b.left < a.left - 1)
          fail.push(`${e.textContent} clipped SVG`);
      }
      return fail;
    });
    assert.deepEqual(issues, [], `${layout} ${last}`);
  };
  try {
    await navigate(page);
    r.gpu = await renderer(page);
    await within();
    assert.equal((await inspect()).rate, "real");
    assert.equal(await locate(".stage canvas").count(), 1);
    await mark("initial");
    ok("Initial frame");
    const initial = await camera(page);
    const box = await getStage();
    const x = box.x + 0.51 * box.width,
      y = box.y + 0.53 * box.height;
    await swipe(x, y, 43, -14);
    const rotated = await camera(page);
    assert(
      Math.abs(rotated.position[0] - initial.position[0]) > 0.035,
      "orbit did not move",
    );
    assert.equal((await inspect()).p, 0, "drag played a key");
    if (touch) {
      await send("touchStart", [x - 33, y], [x + 33, y]);
      for (let i = 1; i <= 5; i++)
        await send(
          "touchMove",
          [x - 33 - i * 2, y + 5],
          [x + 33 + i * 2, y + 5],
        );
      await send("touchEnd");
    } else {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, -95);
    }
    await settle(page);
    const custom = await camera(page);
    assert(custom.zoom > rotated.zoom * 1.01, "zoom");
    assert.equal((await inspect()).p, 0);
    await mark("framing");
    ok("Orbit, pinch or wheel without an accidental note");
    await click(button("Comprendre"), false);
    await click("[data-lesson=geste]");
    assert.equal((await inspect()).nav.mode, "comprendre");
    assert.equal((await inspect()).rate, "slow");
    assert.deepEqual(
      await locate(".stops button").evaluateAll((els) =>
        els.map((e) => e.lastChild.textContent),
      ),
      names,
    );
    const action = await camera(page);
    await within();
    await click('[data-at="echappement"]');
    const escaped = await inspect();
    assert.equal(escaped.p, 0.34);
    assert(Math.abs(escaped.pose.gap - 1.5) < 0.001);
    await mark("lesson");
    if (layout === "mobile" || layout === "small") {
      if (await locate(".fullscreen").isVisible()) {
        await click(".fullscreen");
      } else {
        await click(button("Menu et aide"), false);
        await click(button("Affichage"), false);
        await click(button("Agrandir la scène"));
      }
      assert.equal((await inspect()).nav.full, true);
      assert(
        (await getStage()).height >= device.height * 0.72,
        "Expanded mobile stage",
      );
      const controls = await locate(".shrink").boundingBox();
      const escapeLabel = await locate('.reference[data-active="true"] button')
        .first()
        .boundingBox();
      assert(
        escapeLabel &&
          controls &&
          escapeLabel.y >= controls.y + controls.height,
        "Expanded controls overlap the active part",
      );
      await mark("large");
      await click(".shrink button:first-child");
      compareFrame(action, await camera(page), "mobile fullscreen return");
      assert.equal((await inspect()).p, 0.34);
    }
    const inset = await locate(".inset").isVisible();
    await click(inset ? ".inset" : ".choices button:nth-child(2)");
    assert.equal((await inspect()).nav.reading, "coupe");
    await mark("section");
    await within();
    await click(inset ? ".inset" : ".choices button:first-child");
    compareFrame(action, await camera(page), "cutaway return");
    await click(".choices button:nth-child(3)");
    assert.equal((await inspect()).nav.detail, "escape");
    const detail = await camera(page);
    await mark("detail");
    await tab("Observer");
    const back = await camera(page);
    compareFrame(custom, back, "observer return");
    assert.equal((await inspect()).p, 0.34);
    await mark("return");
    await tab("Comprendre");
    compareFrame(detail, await camera(page), "detail return");
    assert.equal((await inspect()).p, 0.34);
    await click(".choices button:first-child");
    await click(".choices button:last-child");
    assert.equal((await inspect()).nav.reading, "ghost");
    await mark("ghost");
    await click(".choices button:first-child");
    compareFrame(action, await camera(page), "mechanism return");
    ok("Context, cutaway, focus, back to personal framing");
    await page.evaluate(() => {
      window.notes = [];
      window.pianoVisit.clock.trace = (e) => window.notes.push(e);
    });
    const steps = [];
    for (const [i, id] of phases.entries()) {
      await click(`[data-at="${id}"]`);
      const cur = await inspect();
      assert.equal(cur.step, i);
      assert.equal(cur.p, stops[i]);
      assert.equal(await locate(".engraving").getAttribute("data-phase"), id);
      assert(
        Math.abs(
          Number(await locate(".engraving").getAttribute("data-gap")) -
            cur.pose.gap,
        ) < 1e-9,
      );
      assert.equal(await locate(".stops button[aria-pressed=true]").count(), 1);
      assert.equal(
        await locate(".stops button[aria-pressed=true]").getAttribute(
          "data-at",
        ),
        id,
      );
      await within();
      steps.push([
        id,
        cur.p,
        cur.pose.travel,
        cur.pose.gap,
        cur.pose.lifter,
        cur.sound,
        (await locate(".line-bar").boundingBox()).y +
          (await page.evaluate(() => scrollY)),
      ]);
    }
    r.steps = steps;
    const notes = await page.evaluate(() => window.notes.map((e) => e.type));
    assert.deepEqual(notes, ["strike", "attack", "release"]);
    ok("8 phase buttons, diagram, one strike and damping");
    await click(".cta", false);
    await click("dialog .menu button:nth-child(2)", false);
    assert.match(await locate("dialog [aria-live]").textContent(), /rebondit/);
    await mark("recap");
    await click("dialog .link");
    assert.equal((await inspect()).p, 0.34);
    await click(".line-title button", false);
    assert.match(await locate("dialog .metrics").textContent(), /1,50 mm/);
    await mark("metrics");
    await click("dialog header button");
    await click(".choices button:nth-child(2)");
    const cut = await getStage();
    await swipe(
      cut.x + 0.39 * cut.width,
      cut.y + 0.46 * cut.height,
      0.2 * cut.width,
      1,
    );
    const scrub = await inspect();
    assert(scrub.p > 0.44 && scrub.p < 0.64, "scrub section");
    assert.equal(scrub.sound, false);
    await locate("#rail").scrollIntoViewIfNeeded();
    const rail = await locate("#rail").boundingBox();
    await swipe(
      rail.x + 0.25 * rail.width,
      rail.y + 0.5 * rail.height,
      0.5 * rail.width,
      0,
    );
    const slide = await inspect();
    assert(slide.p > 0.65 && slide.p < 0.792, "scrub rail");
    assert.equal(slide.sound, false);
    ok("Recall task, calibrated measures and silent reverse/scrub");
    await click(".choices button:first-child");
    await click(".steps button:last-child");
    await click(".rates button:nth-child(2)");
    assert.equal((await inspect()).p, 0);
    assert.equal((await inspect()).rate, "real");
    await locate(".hold").scrollIntoViewIfNeeded();
    const hold = await locate(".hold").boundingBox();
    if (touch)
      await send("touchStart", [
        hold.x + hold.width * 0.5,
        hold.y + hold.height * 0.5,
      ]);
    else await page.keyboard.down("k");
    await page.waitForFunction(
      () => window.pianoVisit.clock.state === "holding",
    );
    const held = await inspect();
    assert(held.p === 0.65 && held.sound && held.pose.lifter > 0);
    if (touch) await send("touchEnd");
    else await page.keyboard.up("k");
    await page.waitForFunction(() => window.pianoVisit.clock.p === 1);
    await settle(page);
    assert.equal((await inspect()).sound, false);
    ok("Held note and release");
    await click(".rates button:last-child");
    await click(".play", false);
    await page.waitForFunction(() => window.pianoVisit.clock.p > 0.12);
    await click(".play");
    const paused = await inspect();
    assert(paused.state === "paused" && !paused.sound);
    await tab("Observer");
    compareFrame(custom, await camera(page), "after playback");
    assert.equal((await inspect()).p, paused.p);
    await tab("Comprendre");
    assert.equal((await inspect()).p, paused.p);
    await click(".steps button:last-child");
    await tab("Observer");
    ok("Pause, phase preservation, no attack on mode change");
    for (const [i, key] of [
      "ferme",
      "ouvert",
      "demonte",
      "eclate",
      "ouvert",
    ].entries()) {
      const n = [1, 2, 3, 4, 2][i];
      await click(`.stops button:nth-child(${n})`);
      const status = await inspect();
      assert.equal(status.nav.setting, key);
      const groups = status.pose.groups;
      assert.equal(groups.includes("cover"), key !== "demonte");
      assert.equal(
        groups.includes("prop"),
        !["demonte", "eclate"].includes(key),
      );
      assert.equal(groups.includes("key-keyboard"), key !== "eclate");
      await within();
    }
    await click(".choices button:nth-child(2)");
    assert.equal((await inspect()).nav.angle, "profil");
    await click(".choices button:nth-child(3)");
    assert.equal((await inspect()).nav.angle, "dessus");
    await click(".choices button:first-child");
    compareFrame(custom, await camera(page), "direct angles");
    await click(".choices button:first-child");
    compareFrame(initial, await camera(page), "reset");
    ok("4 cabinet settings, return, 3 direct viewpoints and reset");
    await tab("Anatomie");
    await click(button("Repères"));
    const anatomyFrame = await camera(page);
    await click(".twins button:first-child");
    const target = await locate('.reference[data-id="key"]').boundingBox();
    assert(
      target && target.y > 0 && target.y < device.height,
      "The key must be visible after centring",
    );
    const clockBefore = await page.evaluate(
      () => window.notes.filter((n) => n.type === "attack").length,
    );
    if (touch) await page.touchscreen.tap(target.x, target.y);
    else await page.mouse.click(target.x, target.y);
    await page.waitForFunction(
      (count) => window.notes.filter((n) => n.type === "attack").length > count,
      clockBefore,
    );
    await page.waitForFunction(() => window.pianoVisit.clock.p === 1);
    await settle(page);
    await mark("key");
    await click(".choices button:first-child");
    await click(".twins button:last-child");
    assert.equal((await inspect()).nav.isolated, true);
    await click(".twins button:last-child");
    compareFrame(anatomyFrame, await camera(page), "isolated");
    ok("3D key picked at the physical location and anatomy isolation");
    await click(button("Loupe"));
    const lens = await locate(".lens").boundingBox();
    assert(lens.width > 80);
    await mark("glass");
    await click(button("Repères"));
    await click(".catalog button:last-child");
    await click(".states button:nth-child(2)");
    assert.deepEqual((await inspect()).nav.masks, [1, 0, 0, 0, 0, 0, 0, 0, 0]);
    await mark("layers");
    await click(".inventory-title button");
    await tab("Observer");
    await click(".mast .tools button:first-child");
    assert.equal(
      await page.evaluate(() => window.pianoVisit.clock.muted),
      true,
    );
    await click(".mast .tools button:first-child");
    await click("footer button:last-child", false);
    assert((await locate("dialog a").count()) >= 7);
    await mark("sources");
    await click("dialog header button");
    ok("Lens, layer masks, mute and sources");
    if (!touch) {
      await press("c");
      assert.equal((await inspect()).p, 1);
      await press("Escape");
      assert.equal((await inspect()).p, 0);
      await press("PageDown");
      assert.equal((await inspect()).p, 0.21);
      await press("PageUp");
      await press("2");
      await press("End");
      assert.equal((await inspect()).nav.reading, "coupe");
      await locate("#rail").focus();
      await press("End");
      assert.equal((await inspect()).p, 1);
      await press("Home");
      await press("ArrowRight");
      assert.equal((await inspect()).p, 0.21);
      await press("3");
      await press("l");
      assert.equal((await inspect()).nav.labels, false);
      await press("f");
      assert.equal((await inspect()).nav.full, true);
      await press("Escape");
      assert.equal((await inspect()).nav.full, false);
      await press("o");
      await press("ArrowRight");
      await press("+");
      await press("a");
      const changed = await camera(page);
      assert.notEqual(changed.zoom, initial.zoom);
      const link = (await inspect()).frame;
      await navigate(page, link);
      const restored = await camera(page);
      for (const k of [
        "position",
        "orientation",
        "target",
        "projection",
        "zoom",
      ])
        for (const [i, x] of [changed[k]].flat().entries())
          assert(
            Math.abs(x - [restored[k]].flat()[i]) < 0.0002,
            `Share link ${k}`,
          );
      ok("Keyboard, zoom, full view, shareable camera");
    }
    assert.deepEqual(errors, []);
    console.log(layout, r.gpu.renderer, r.checks.length, "checks");
  } catch (e) {
    console.warn(layout, "last check", last);
    r.error = String(e);
    r.inspect = await inspect().catch(() => null);
    await mark("failure").catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const name of layouts) await verify(name);
} finally {
  await save(root, "report.json", {
    checks,
    errors,
    browser: browser.version(),
    home,
  });
  await browser.close();
}
