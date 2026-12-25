import assert from "node:assert/strict";
import { home, launch, pageFor } from "./browser.mjs";

const witness = "http://127.0.0.1:5697/";
const browser = await launch();
const errors = [];
const ids = ["geste", "apres", "pedale", "registres", "repetition"];
try {
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [800, 800],
    [799, 800],
    [768, 1024],
    [390, 844],
    [360, 740],
    [320, 650],
  ]) {
    const touch = width <= 1024;
    for (const origin of [witness, home]) {
      const expected = width >= 800 ? "a" : "c";
      const variant = origin === home ? null : expected;
      const page = await pageFor(
        browser,
        { width, height, touch },
        errors,
        { reducedMotion: "reduce" },
        origin,
      );
      try {
        const suffix = variant ? `&galerie=${variant}` : "";
        await page.goto(`${origin}?mode=comprendre&visite=premiere${suffix}`);
        const cards = page.locator("[data-lesson]");
        await cards.first().waitFor();
        await page.evaluate(async () => {
          await Promise.all([
            document.fonts.ready,
            ...Array.from(document.images, (img) => img.decode()),
          ]);
        });
        const data = await cards.evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            const cells = Array.from(el.children)
              .map((c) => c.getBoundingClientRect())
              .filter((b) => b.width);
            return {
              id: el.dataset.lesson,
              x: r.x,
              y: r.y,
              width: r.width,
              bottom: r.bottom,
              illustration: Math.round(
                el.querySelector("img").getBoundingClientRect().width,
              ),
              fits:
                el.scrollWidth === el.clientWidth &&
                cells.every(
                  (c) =>
                    c.left >= r.left &&
                    c.right <= r.right &&
                    c.bottom <= r.bottom,
                ) &&
                cells.every((c, i) =>
                  cells
                    .slice(i + 1)
                    .every(
                      (d) =>
                        Math.min(c.right, d.right) - Math.max(c.left, d.left) <
                          1 ||
                        Math.min(c.bottom, d.bottom) - Math.max(c.top, d.top) <
                          1,
                    ),
                ),
            };
          }),
        );
        console.log(
          width,
          origin === home ? "hybride" : `témoin ${expected}`,
          data[0].illustration,
          data[4].illustration,
          Math.round(data[4].bottom),
        );
        assert.deepEqual(
          data.map((c) => c.id),
          ids,
        );
        assert.ok(
          data.every((c) => c.fits && c.x >= 0 && c.x + c.width <= width),
        );
        if (origin === witness) continue;
        const list = page.locator(".discovery .lesson-list");
        assert.equal(await list.getAttribute("data-gallery"), expected);
        assert.deepEqual(await list.locator(".number").allTextContents(), [
          "01",
          "02",
          "03",
          "04",
          "05",
        ]);
        assert.ok(
          await list.evaluate((el) =>
            Array.from(el.querySelectorAll("img")).every((img) => {
              const frame = img.parentElement.getBoundingClientRect();
              const image = img.getBoundingClientRect();
              return (
                Math.abs(image.width - 2 * image.height) < 1 &&
                Math.abs(
                  image.x + image.width / 2 - frame.x - frame.width / 2,
                ) < 1 &&
                Math.abs(
                  image.y + image.height / 2 - frame.y - frame.height / 2,
                ) < 1
              );
            }),
          ),
        );
        assert.ok(data.at(-1).bottom <= height);
        assert.equal(
          new Set(data.map((c) => c.y)).size,
          expected === "a" ? 2 : 5,
        );
        if (expected === "a")
          assert.ok(
            Math.abs(data[3].x + data[4].x + data[4].width - width) < 2,
          );
        const active = () =>
          page.evaluate(() => document.activeElement.dataset.lesson);
        await cards.first().press("ArrowDown");
        assert.equal(await active(), expected === "c" ? "apres" : "registres");
        await page.keyboard.press("Home");
        assert.equal(await active(), "geste");
        await page.keyboard.press("ArrowRight");
        assert.equal(await active(), "apres");
        await page.keyboard.press("End");
        assert.equal(await active(), "repetition");
        if (width === 800) {
          for (const [w, layout] of [
            [799, "c"],
            [800, "a"],
          ]) {
            await page.setViewportSize({ width: w, height });
            await page
              .locator(`.discovery [data-gallery="${layout}"]`)
              .waitFor();
            assert.equal(await active(), "repetition");
          }
        }
        if (touch) await cards.last().tap();
        else await page.keyboard.press("Enter");
        await page.locator("#go").waitFor();
        await page.waitForURL(/parcours=repetition/);
        assert.equal(new URL(page.url()).searchParams.get("galerie"), variant);
        const stored = () =>
          page.evaluate(() =>
            localStorage.getItem("inside-piano.comprendre.v1"),
          );
        assert.ok(!(await stored()).includes("galerie"));
        const picker = page.locator(".heading .opener");
        await picker.press("Enter");
        await page.locator(".flyout .all").press("Enter");
        const album = page.locator(".catalogue.album");
        await album.waitFor();
        assert.equal(await album.locator("[data-lesson]").count(), 5);
        assert.ok(
          await album.evaluate((el) => el.clientWidth === el.scrollWidth),
        );
        const albumLayout =
          (await album.locator(".lesson-list").boundingBox()).width >= 736
            ? "a"
            : "c";
        await album.locator(`[data-gallery="${albumLayout}"]`).waitFor();
        assert.equal(await active(), "repetition");
        if (width === 800) assert.equal(albumLayout, "c");
        await page.keyboard.press("Escape");
        await page.waitForFunction(() =>
          document.activeElement.matches(".heading .opener"),
        );
        if (width === 1440) {
          await page.locator("#key").click();
          for (let i = 0; i < 3; i++) await page.locator("#go").press("Enter");
          await page.locator('[data-rise="45"]').click();
          await page.waitForURL(/remontee=0.45/);
          await page.goto(`${origin}?mode=comprendre${suffix}`);
          assert.equal(await page.locator("#rise").inputValue(), "45");
          assert.equal(await page.locator("#score").textContent(), "1 frappe");
        }
      } finally {
        await page.context().close();
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
