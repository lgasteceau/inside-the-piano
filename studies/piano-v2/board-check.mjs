import assert from "node:assert/strict";

// The only check that can contact external hosts. Run explicitly with
// --review to allow the four credited images in addition to loopback.
export async function reviewBoard(
  browser,
  errors,
  { url, app, views, section, examples },
) {
  const looks = ["A", "B", "C"];
  const p = await browser.newPage({
    locale: "fr-FR",
    hasTouch: true,
    isMobile: true,
    viewport: { width: 1440, height: 900 },
  });
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  const remote = new Set(views.map((v) => v.photo));
  let offline = false;
  await p.route("**/*", (route) => {
    const src = route.request().url();
    if (src.startsWith(url)) return route.continue();
    if (!remote.has(src)) errors.push(src);
    return !offline && remote.has(src) ? route.continue() : route.abort();
  });
  const reply = await p.goto(`${url}#${views[1].id}`);
  assert.match(reply.headers()["x-robots-tag"], /noindex/);
  const sizes = await p.locator("section img").evaluateAll(async (images) =>
    Promise.all(
      images.map(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }),
    ),
  );
  assert.equal(sizes.length, 16);
  const links = p.locator(`#${section} tbody a`);
  assert.equal(await links.count(), examples.length);
  for (const [i, query] of examples.entries()) {
    const href = await links.nth(i).getAttribute("href");
    assert.equal(href, `${app}?${query}&rendu=C`);
  }
  console.log("References and renders", JSON.stringify(sizes));
  const modal = p.locator("dialog");
  const open = modal.locator("a");
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 650],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    const tap = width < 1200;
    for (const v of views) {
      const section = p.locator(`#${v.id}`);
      const button = section.locator(".compare");
      if (tap) await button.tap();
      else await button.press("Enter");
      assert.ok(await modal.isVisible());
      const slider = modal.locator("input");
      assert.equal(await slider.inputValue(), "50");
      assert.ok(await slider.evaluate((x) => x === document.activeElement));
      if (tap) {
        const { x, y, width: w, height: h } = await slider.boundingBox();
        await p.touchscreen.tap(x + w * 0.72, y + h * 0.5);
        assert.ok(Number(await slider.inputValue()) > 60);
      } else {
        await p.keyboard.press("ArrowRight");
        assert.equal(await slider.inputValue(), "51");
      }
      for (const [key, value] of [
        ["End", "100"],
        ["Home", "0"],
      ]) {
        await slider.press(key);
        assert.equal(await slider.inputValue(), value);
        assert.ok(
          await modal.evaluate(
            (d) =>
              d.scrollWidth <= d.clientWidth + 1 &&
              document.documentElement.scrollWidth === innerWidth,
          ),
        );
      }
      for (const [index, pair] of [
        [4, "A/B"],
        [5, "B/C"],
        [6, "A/C"],
      ]) {
        const control = modal.locator(".modes button").nth(index);
        if (tap) await control.tap();
        else await control.press("Enter");
        const [left, right] = pair.split("/");
        for (const [selector, letter] of [
          ["#front", left],
          ["#after", right],
        ]) {
          const image = modal.locator(selector);
          assert.equal(
            await image.getAttribute("src"),
            `${v.id}-${letter}.webp`,
          );
          await image.evaluate((img) => img.decode());
        }
        assert.equal(
          await slider.evaluate((x) => x === document.activeElement),
          true,
        );
        assert.equal(
          await open.getAttribute("href"),
          `${app}?${v.query}&rendu=${right}`,
        );
      }
      for (const i of [1, 2, 3, 0]) {
        const b = modal.locator(".modes button").nth(i);
        if (tap) await b.tap();
        else await b.press("Enter");
        const img = modal.locator("#front");
        await img.evaluate((im) => im.decode());
        assert.equal(await b.getAttribute("aria-pressed"), "true");
        const href = await section
          .locator("figure")
          .nth(i)
          .locator("a")
          .first()
          .getAttribute("href");
        assert.equal(await open.getAttribute("href"), href);
        if (i === 0) assert.equal(href, v.source);
        else {
          const target = new URL(href);
          assert.equal(target.port, new URL(app).port);
          assert.equal(target.searchParams.get("rendu"), looks[i - 1]);
          for (const [key, value] of new URLSearchParams(v.query))
            assert.equal(target.searchParams.get(key), value);
        }
        assert.ok(
          await modal.evaluate(
            (d) =>
              d.scrollWidth <= d.clientWidth + 1 &&
              document.documentElement.scrollWidth === innerWidth &&
              d.querySelector("#front").clientWidth > 120,
          ),
          `width ${width}`,
        );
      }
      if (tap) await modal.locator("#close").tap();
      else {
        await p.keyboard.press("ArrowRight");
        assert.equal(
          await modal.locator(".modes [aria-pressed=true]").textContent(),
          "A",
        );
        await p.keyboard.press("Escape");
        assert.ok(await button.evaluate((b) => b === document.activeElement));
      }
      assert.equal(await modal.isVisible(), false);
    }
    console.log("Comparison", width, height, "OK");
  }
  offline = true;
  await p.reload();
  assert.equal(await p.locator(".photo:disabled").count(), 4);
  await p.locator(".compare").first().click();
  assert.ok(await modal.locator(".modes button").first().isDisabled());
  await modal
    .locator("img")
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  assert.equal(
    await modal
      .locator("img")
      .evaluateAll(
        (images) => images.filter((img) => img.naturalWidth > 0).length,
      ),
    2,
  );
  await p.close();
  console.log("Offline split OK");
}
