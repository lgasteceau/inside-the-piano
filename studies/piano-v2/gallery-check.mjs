import assert from "node:assert/strict";
import { home, launch, pageFor } from "./browser.mjs";

const witness = "http://127.0.0.1:5696/";
const browser = await launch();
const errors = [];
const ids = ["geste", "apres", "pedale", "registres", "repetition"];
try {
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [390, 844],
    [360, 740],
    [320, 650],
  ]) {
    const touch = width <= 1024;
    for (const variant of ["", "a", "b", "c"]) {
      const origin = variant ? home : witness;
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
          variant || "témoin",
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
        if (!variant) continue;
        assert.ok(data.at(-1).bottom <= height);
        assert.equal(
          new Set(data.map((c) => c.y)).size,
          width <= 740 || variant === "c" ? 5 : variant === "a" ? 2 : 3,
        );
        if (width > 740 && variant === "a")
          assert.ok(
            Math.abs(data[3].x + data[4].x + data[4].width - width) < 2,
          );
        if (width > 740 && variant === "b")
          assert.ok(data[4].width >= 2 * data[0].width);
        const active = () =>
          page.evaluate(() => document.activeElement.dataset.lesson);
        await cards.first().press("ArrowDown");
        assert.equal(
          await active(),
          width <= 740 || variant === "c"
            ? "apres"
            : variant === "a"
              ? "registres"
              : "pedale",
        );
        await page.keyboard.press("Home");
        assert.equal(await active(), "geste");
        await page.keyboard.press("ArrowRight");
        assert.equal(await active(), "apres");
        await page.keyboard.press("End");
        assert.equal(await active(), "repetition");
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
