import assert from "node:assert/strict";
import {
  launch,
  devices,
  pageFor,
  settle,
  home,
  destination,
  save,
} from "./browser.mjs";
const browser = await launch(),
  errors = [],
  root = await destination(),
  report = [];
try {
  for (const k of (
    process.env.PIANO_LAYOUT || "pc,desktop,tablet,mobile,small"
  ).split(",")) {
    const device = { ...devices[k], dpr: 1 },
      reduced = k === "small";
    for (const release of ["v242", "d2", "v241"]) {
      console.log(k, release);
      const origin =
        release === "v242"
          ? home
          : release === "d2"
            ? "http://127.0.0.1:5688/"
            : "http://127.0.0.1:5686/";
      const p = await pageFor(
        browser,
        device,
        errors,
        { reducedMotion: reduced ? "reduce" : "no-preference" },
        origin,
      );
      const url = `${origin}?inspect&mode=comprendre${release === "d2" ? "&selecteur=d2" : ""}`;
      const tap = async (s) =>
        device.touch ? p.locator(s).tap() : p.locator(s).click();
      const ready = async () => {
        await p.waitForSelector("[data-ready=true]");
        await settle(p);
        assert.equal(
          await p.evaluate(() => window.pianoVisit.nav.fallback),
          false,
        );
      };
      const row = { k, release, shots: {}, switches: [] };
      const shot = async (label) => {
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((x) => x.decode()));
          await Promise.all(
            document
              .getAnimations()
              .filter(
                (a) =>
                  a.effect.getTiming().iterations === 1 &&
                  a.effect.getTiming().duration < 350,
              )
              .map((a) => a.finished.catch(() => {})),
          );
        });
        const data = await p.evaluate(() => {
          const canvas = document.querySelector(".stage canvas");
          const r = canvas?.getBoundingClientRect();
          return {
            scene: r ? [r.x, r.y, r.width, r.height] : null,
            scroll: document.documentElement.scrollWidth - innerWidth,
            bytes: performance
              .getEntriesByType("resource")
              .reduce((n, e) => n + e.encodedBodySize, 0),
            images: performance
              .getEntriesByType("resource")
              .filter((e) => /\/(geste|apres|pedale)-/.test(e.name))
              .reduce((n, e) => n + e.encodedBodySize, 0),
          };
        });
        assert.equal(data.scroll, 0);
        row.shots[label] = data;
        await p.screenshot({
          path: `${root}/${k}-${release}-${label}.png`,
          animations: "disabled",
        });
      };
      const esc = async (selector) => {
        await p.keyboard.press("Escape");
        await p.waitForFunction(
          (s) => document.activeElement.matches(s),
          selector,
        );
        assert.equal(await p.locator(".catalogue").count(), 0);
      };
      const choice = (name) => tap(`[data-lesson=${name}]`);
      const choose = async (name) => {
        await tap(".opener");
        await choice(name);
        await ready();
      };
      if (release !== "v241") {
        await p.goto(url);
        await p.waitForSelector(".discovery");
        assert.equal(await p.locator("canvas,select").count(), 0);
        assert.equal(await p.locator("[data-lesson]").count(), 3);
        await shot("first");
        await p.locator("[data-lesson=geste]").press("End");
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "pedale",
        );
        await choice("apres");
        await ready();
        await tap("[data-stop=cordes]");
        await ready();
        await p.goto(url);
        await ready();
        assert.equal(
          await p.evaluate(() => window.pianoVisit.nav.after),
          "cordes",
        );
        await shot("return");
        assert.equal(row.shots.return.images, 0);
        await p.locator(".opener").press("Enter");
        await shot("menu");
        assert.equal(row.shots.menu.images, 0);
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "apres",
        );
        await p.keyboard.press("Home");
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "geste",
        );
        await esc(".opener");
        await tap(".catalogue-link");
        await shot("all");
        await esc(".catalogue-link");
        await tap(".opener");
        await tap(".all");
        await p.waitForSelector(".album[open]");
        await esc(".opener");
        await p.keyboard.press("PageDown");
        await ready();
        const phase = await p.evaluate(() => window.pianoVisit.clock.p);
        assert(phase > 0);
        await choose("pedale");
        await tap(".lyre-view");
        await tap(".do-key");
        await p.waitForFunction(
          () =>
            window.pianoVisit.clock.sounding &&
            window.pianoVisit.clock.state === "holding",
        );
        await tap(".opener");
        assert.deepEqual(
          await p.evaluate(() => {
            const c = window.pianoVisit.clock;
            return [c.sounding, c.pedal, c.live];
          }),
          [false, false, false],
        );
        await choice("apres");
        await ready();
        assert.deepEqual(
          await p.evaluate(() => [
            window.pianoVisit.nav.after,
            window.pianoVisit.clock.p,
          ]),
          ["cordes", phase],
        );
        await choose("geste");
        for (const name of ["apres", "geste", "apres", "geste"]) {
          await tap(".opener");
          await p.evaluate(() =>
            document.addEventListener(
              "click",
              () => {
                window.start = performance.now();
              },
              { once: true, capture: true },
            ),
          );
          await choice(name);
          await ready();
          row.switches.push(
            await p.evaluate(() =>
              Math.round(performance.now() - window.start),
            ),
          );
        }
      }
      if (release !== "d2") {
        for (const [label, q] of [
          ["geste", "parcours=geste&phase=echappement"],
          ["cordes", "parcours=apres&etape=cordes&phase=tenue&vitesse=reel"],
          ["pedale", "parcours=pedale"],
          ["piano", "parcours=pedale&plan=piano"],
        ]) {
          await p.goto(`${url}&${q}`);
          await ready();
          if (release === "v242")
            assert.equal(await p.locator("select,.discovery").count(), 0);
          await shot(label);
          if (release === "v241")
            assert.deepEqual(
              row.shots[label].scene,
              report.find((r) => r.k === k && r.release === "v242").shots[label]
                .scene,
            );
        }
      }
      console.log(JSON.stringify(row));
      report.push(row);
      await p.close();
    }
  }
  assert.deepEqual(errors, []);
  await save(root, "metrics.json", report);
} finally {
  await browser.close();
  console.log(errors);
}
