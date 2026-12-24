import assert from "node:assert/strict";
import {
  launch,
  devices,
  pageFor,
  settle,
  destination,
  save,
} from "./browser.mjs";
const b = await launch(),
  errors = [],
  root = await destination(),
  rows = [];
const home = "http://127.0.0.1:5688/";
try {
  for (const k of (process.env.PIANO_LAYOUT || "pc,tablet,mobile,small").split(
    ",",
  )) {
    const device = { ...devices[k], dpr: 1 };
    for (const size of [3, 6])
      for (const id of ["d1", "d2", "d3"]) {
        const key = [k, id, size].join("-");
        console.log(key);
        const p = await pageFor(
          b,
          device,
          errors,
          {
            reducedMotion:
              k === "small" || k === "mobile" ? "reduce" : "no-preference",
          },
          home,
        );
        const url = `${home}?inspect&mode=comprendre&selecteur=${id}${size === 6 ? "&simulation=6" : ""}`;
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
        const row = { key, shots: {}, transitions: [] };
        const bytes = () =>
          p.evaluate(() =>
            performance
              .getEntriesByType("resource")
              .filter((e) => /\/(geste|apres|pedale)-/.test(e.name))
              .reduce((n, e) => n + e.encodedBodySize, 0),
          );
        const shot = async (label) => {
          await p.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].map((x) => x.decode()));
          });
          const data = await p.evaluate(() => {
            const box = (s) => {
              const el = document.querySelector(s);
              if (!el) return null;
              const { x, y, width, height } = el.getBoundingClientRect();
              return [
                x,
                y,
                width,
                height,
                el.scrollHeight - el.clientHeight,
              ].map(Math.round);
            };
            return {
              scene: box(".stage canvas"),
              panel: box(".catalogue"),
              scroll: document.documentElement.scrollWidth - innerWidth,
              images: document.querySelectorAll(".catalogue img").length,
              choices: document.querySelectorAll("[data-lesson]").length,
              examples: document.querySelectorAll(".examples>div>div").length,
            };
          });
          assert.equal(data.scroll, 0);
          if (data.panel) {
            assert.equal(data.choices, 3);
            assert.equal(data.examples, size - 3);
            assert.equal(await p.locator(".examples :is(button,a)").count(), 0);
          }
          row.shots[label] = data;
          await p.screenshot({ path: `${root}/${key}-${label}.png` });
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
        await p.goto(url);
        if (id === "d2") {
          await p.waitForSelector(".discovery");
          assert.equal(await p.locator("canvas").count(), 0);
        } else {
          await ready();
          assert.equal(await bytes(), 0);
          await tap(".opener");
        }
        await shot("first");
        row.initialImages = await bytes();
        assert.equal(row.initialImages > 0, id !== "d1");
        await choice("apres");
        await ready();
        await tap("[data-stop=cordes]");
        await ready();
        await p.evaluate(() => scrollTo(0, 0));
        await p.waitForTimeout(100);
        if (id === "d2") {
          await p.goto(url);
          await ready();
          assert.equal(
            await p.evaluate(() => window.pianoVisit.nav.after),
            "cordes",
          );
        }
        await shot("scene");
        assert.equal(await p.locator("select").count(), 0);
        await p.locator(".opener").press("Enter");
        await shot("return");
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "apres",
        );
        await p.keyboard.press("End");
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "pedale",
        );
        await p.keyboard.press("Home");
        assert.equal(
          await p.evaluate(() => document.activeElement.dataset.lesson),
          "geste",
        );
        await esc(".opener");
        await tap(".catalogue-link");
        await shot("all");
        row.afterImages = await bytes();
        assert.equal(
          await p.locator("dialog[open]").count(),
          id === "d3" ? 0 : 1,
        );
        await esc(".catalogue-link");
        if (id !== "d3") {
          await tap(".opener");
          await tap(".all");
          await p.waitForSelector(".album[open]");
          await esc(".opener");
        }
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
        await p.keyboard.down("k");
        await p.waitForFunction(
          () =>
            window.pianoVisit.clock.sounding &&
            window.pianoVisit.clock.state === "holding",
        );
        await tap(".catalogue-link");
        await p.keyboard.up("k");
        assert.equal(
          await p.evaluate(() => window.pianoVisit.clock.sounding),
          false,
        );
        await choice("geste");
        await ready();
        assert.equal(await p.evaluate(() => window.pianoVisit.nav.after), null);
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
          row.transitions.push(
            await p.evaluate(() =>
              Math.round(performance.now() - window.start),
            ),
          );
        }
        if (id === "d2") {
          await tap(".replay");
          await p.waitForSelector(".discovery");
          await choice("pedale");
          await ready();
          await p.goto(url);
          await ready();
          assert(await p.evaluate(() => window.pianoVisit.nav.sustain));
          await p.goto(`${url}&visite=premiere&parcours=apres&etape=table`);
          await ready();
          assert.equal(
            await p.evaluate(() => window.pianoVisit.nav.after),
            "table",
          );
        }
        console.log(JSON.stringify(row));
        rows.push(row);
        await p.close();
      }
  }
  assert.deepEqual(errors, []);
  await save(root, "metrics.json", rows);
} finally {
  await b.close();
  console.log(errors);
}
