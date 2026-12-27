import assert from "node:assert/strict";
import { join } from "node:path";
import {
  launch,
  devices,
  pageFor,
  navigate,
  settle,
  destination,
} from "./browser.mjs";
const dir = await destination();
const browser = await launch(),
  errors = [];
try {
  for (const kind of (
    process.env.PIANO_LAYOUT || "desktop,pc,tablet,mobile"
  ).split(",")) {
    const p = await pageFor(browser, { ...devices[kind], dpr: 1 }, errors);
    await navigate(p);
    const state = () =>
      p.evaluate(() => {
        const v = window.pianoVisit;
        return {
          ...v.nav,
          ...v.api.read(),
          width: document.documentElement.scrollWidth,
          height: document.body.scrollHeight,
        };
      });
    const shot = async (id) => {
      await settle(p);
      const s = await state();
      console.log(kind, id, s.width, s.height, s.mode, s.phase);
      assert.equal(s.width, devices[kind].width);
      await p.screenshot({ path: join(dir, kind + id + ".png") });
    };
    const click = async (selector) => {
      const target = p.locator(selector).first();
      if (devices[kind].touch) await target.tap();
      else await target.click();
      await settle(p);
    };
    const choose = (label) =>
      click('.catalog button:has-text("' + label + '")');
    const button = (label) => click('button:text-is("' + label + '")');
    assert.equal((await state()).labels, false);
    await shot("obs");
    if (kind === "desktop") {
      await button("Fermé");
      await button("Démonté");
      await button("Éclaté");
      await shot("eclate");
      await button("Ouvert");
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("+");
      await settle(p);
    }
    await click('[aria-label="Repères"]');
    const before = await state();
    await click('.reference[data-id="strings"] button');
    const after = await state();
    assert.equal(after.mode, "anatomie");
    assert.equal(after.piece, "strings");
    for (const k of ["az", "el", "zoom"])
      assert.ok(Math.abs(before.frameData[k] - after.frameData[k]) < 1e-5, k);
    assert.deepEqual(before.target, after.target);
    if (kind === "desktop") {
      await p.keyboard.press("r");
      await settle(p);
    }
    await shot("ana");
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector(".photo").getBoundingClientRect().right <=
          document.querySelector(".prose").getBoundingClientRect().left,
      ),
    );
    await choose("Clavier");
    await button("Masquée");
    const view = await state();
    assert.ok(
      !view.groups.includes("key-keyboard") &&
        view.groups.includes("lyre") &&
        view.visibleParts.includes("hammer") &&
        !view.visibleParts.includes("key"),
    );
    await choose("Pédales");
    await button("Translucide");
    await shot("mask");
    assert.ok(!(await state()).groups.includes("lyre"));
    await choose("Mécanique");
    const prior = await state();
    await button("Isoler");
    await shot("iso");
    assert.ok((await state()).visibleParts.includes("hammer"));
    await button("Restaurer");
    assert.deepEqual((await state()).masks, prior.masks);
    await button("Masquée");
    assert.ok(!(await state()).visibleParts.includes("hammer"));
    await button("Visible");
    await button("Tout afficher");
    await button("Comprendre");
    await click('[data-at="echappement"]');
    await shot("exp");
    await click('.choices button:text-is("Coupe")');
    await shot("coupe");
    await button("Observer");
    assert.equal((await state()).phase, 0.34);
    await p.locator("[data-workspace]").focus();
    await p.keyboard.press("n");
    await settle(p);
    assert.equal((await state()).mode, "anatomie");
    await p.keyboard.press("c");
    await settle(p);
    assert.equal((await state()).reading, "coupe");
    assert.equal((await state()).phase, 0.34);
    await p.keyboard.press("o");
    await settle(p);
    if (kind === "desktop") {
      await p.keyboard.press("r");
      await settle(p);
      const bounds = (await state()).bounds;
      await p.mouse.click(
        bounds.x + bounds.width * 0.5,
        bounds.y + bounds.height * 0.32,
      );
      await settle(p);
      assert.equal((await state()).mode, "anatomie");
      console.log("Scene pick", (await state()).piece);
      await button("Comprendre");
      await click('.choices button:text-is("Mécanique")');
      for (const id of [
        "repos",
        "transmission",
        "echappement",
        "frappe",
        "rebond",
        "tenue",
        "retour",
        "relachement",
      ])
        await click('[data-at="' + id + '"]');
      assert.equal((await state()).phase, 1);
    }
    await button("Anatomie");
    await choose("Pédales");
    await button("Translucide");
    const back = await state();
    const links = p.locator(".notice .pedal-links");
    assert.ok(
      await links.getByRole("button", { name: "Pédale douce" }).isVisible(),
    );
    const link = links.getByRole("button", { name: "Pédale forte" });
    if (devices[kind].touch) await link.tap();
    else await link.press("Enter");
    await settle(p);
    const lesson = await state();
    assert.equal(lesson.mode, "comprendre");
    assert.equal(lesson.detail, "mute");
    assert.equal(lesson.phase, 0);
    assert.equal(
      await p.locator(".opener").getAttribute("data-course"),
      "pedale",
    );
    await button("Anatomie");
    assert.deepEqual((await state()).masks, back.masks);
    assert.equal((await state()).piece, "lyre");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
