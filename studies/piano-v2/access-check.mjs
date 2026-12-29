import assert from "node:assert/strict";
import { home, launch, pageFor } from "./browser.mjs";

const browser = await launch();
const errors = [];
const routes = [
  "mode=observer",
  "mode=anatomie",
  "visite=premiere",
  "parcours=pedale&cote=gauche",
  "parcours=pedale&cote=centre&centre=1&retenues=C4,E4&revenus=G4",
  "parcours=apres&etape=table&phase=tenue",
  "parcours=apres&etape=table&mesure=micros",
  ...["geste", "apres", "pedale", "registres", "repetition"].map(
    (id) => `parcours=${id}`,
  ),
];
const url = (q) =>
  `${home}?${q.startsWith("mode=") ? q : `mode=comprendre&${q}`}`;
async function ready(page, route) {
  await page.goto(url(route));
  if (route.startsWith("visite"))
    await page.locator("[data-lesson]").first().waitFor();
  else if (route.startsWith("parcours=repetition"))
    await page.locator(".paper-cases, #go").first().waitFor();
  else if (route.startsWith("parcours=registres"))
    await page.locator(".registers .row").first().waitFor();
  else await page.locator("[data-ready=true]").waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function layout(page, scale) {
  return page.evaluate(async (scale) => {
    const root = document.querySelector(".stage")?.shadowRoot;
    const els = [
      ...document.querySelectorAll("body *"),
      ...(root?.querySelectorAll("*") ?? []),
    ].filter((e) => e instanceof HTMLElement && !e.matches("style,script"));
    if (scale === 2) {
      // Freeze the starting size per text node before doubling, including the shadow tree.
      const text = els.filter((el) =>
        [...el.childNodes].some(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        ),
      );
      const sizes = text.map((e) => parseFloat(getComputedStyle(e).fontSize));
      text.forEach((e, i) => {
        e.style.fontSize = `${2 * sizes[i]}px`;
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
    const visible = (s) => {
      const el = document.querySelector(s);
      return (
        !!el &&
        el.offsetWidth > 1 &&
        el.offsetHeight > 1 &&
        el.checkVisibility({ visibilityProperty: true }) &&
        getComputedStyle(el).clipPath === "none"
      );
    };
    return {
      question:
        visible(".heading h1") &&
        document.querySelector(".heading h1").textContent.trim().endsWith("?"),
      position:
        visible(".heading .opener strong") &&
        visible(".heading .opener .number"),
      silentLabel:
        !document.querySelector(".mast .silent") ||
        visible(".mast .silent span"),
      width: document.documentElement.scrollWidth,
      reflow: document.querySelector(".lab").dataset.largeText,
      clipped: els
        .filter(
          (e) =>
            e.matches("button") &&
            e.clientWidth > 0 &&
            e.checkVisibility({ visibilityProperty: true }) &&
            e.scrollWidth > e.clientWidth + 3,
        )
        .map((e) => [
          e.textContent.slice(0, 20),
          e.className,
          e.scrollWidth,
          e.clientWidth,
        ]),
    };
  }, scale);
}
try {
  for (const width of [1440, 320, 1024]) {
    const p = await pageFor(
      browser,
      {
        width,
        height: width === 320 ? 650 : width === 1440 ? 900 : 768,
        touch: width < 1440,
      },
      errors,
      { reducedMotion: "reduce" },
    );
    const cdp = await p.context().newCDPSession(p);
    let named = 0;
    for (const fallback of [true, false]) {
      for (const route of routes) {
        await ready(
          p,
          route +
            (fallback
              ? "&diagramme=1"
              : route === "parcours=repetition"
                ? "&etude=feutres"
                : ""),
        );
        const { nodes } = await cdp.send("Accessibility.getFullAXTree");
        const controls = nodes.filter(
          (n) =>
            !n.ignored &&
            [
              "button",
              "slider",
              "checkbox",
              "link",
              "combobox",
              "textbox",
            ].includes(n.role.value),
        );
        assert.ok(controls.length > 0);
        assert.deepEqual(
          controls
            .filter((n) => !n.name?.value?.trim())
            .map((n) => n.role.value),
          [],
          route,
        );
        named += controls.length;
        if (fallback)
          assert.deepEqual(
            await p.evaluate(() =>
              performance
                .getEntriesByType("resource")
                .filter((e) =>
                  /three-module|PianoScene|do4-runtime|\.mp3/.test(e.name),
                )
                .map((e) => e.name),
            ),
            [],
            route,
          );
        for (const scale of [1, 2]) {
          const result = await layout(p, scale);
          assert.equal(result.reflow, String(scale === 2));
          const label = JSON.stringify({ route, width, fallback, scale });
          assert.equal(result.width, width, label);
          assert.deepEqual(result.clipped, [], label);
          if (route.startsWith("parcours=")) {
            assert.ok(result.question, label + " · question");
            assert.ok(result.position, label + " · parcours");
            assert.ok(result.silentLabel, label + " · sans son");
          }
          if (!fallback && route === "parcours=repetition") {
            const trigger = p.locator(".finish-toggle");
            await trigger.press("Enter");
            const menu = p.locator(".finish-menu:popover-open");
            await menu.waitFor();
            const r = await menu.boundingBox(),
              t = await trigger.boundingBox();
            assert.ok(
              r.x >= 0 &&
                r.x + r.width <= width + 1 &&
                r.y + r.height <= p.viewportSize().height + 1,
              label,
            );
            assert.ok(
              t.y + t.height <= r.y,
              label + " · menu devant le bouton",
            );
            assert.ok(
              await menu.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
              label + " · rendu",
            );
            await p.keyboard.press("Escape");
          }
          if (route.includes("cote=centre")) {
            // A two-line caption must not move Do7's wires above Sol4's.
            const wires = await p
              .locator(".sos-note")
              .evaluateAll((keys) =>
                keys.map(
                  (k) =>
                    k.querySelector(".sos-wire").getBoundingClientRect()
                      .bottom - k.getBoundingClientRect().top,
                ),
              );
            assert.equal(wires.length, 4, label);
            for (const i of [0, 2])
              assert.ok(Math.abs(wires[i] - wires[i + 1]) < 1, label);
          }
        }
      }
      console.log(width, fallback ? "schémas" : "3D", named, "noms cumulés");
    }
    await p.close();
  }
  const p = await pageFor(browser, { width: 390, height: 844 }, errors, {
    reducedMotion: "reduce",
  });
  // Simulate absence of the API, rather than relying on a URL switch.
  await p.addInitScript(() => {
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind.includes("webgl")) throw Error("Tentative WebGL");
      return get.call(this, kind, ...args);
    };
  });
  for (const route of routes) await ready(p, route);
  const main = p.locator("[data-workspace]");
  const menu = p.getByRole("button", { name: "Menu et aide" });
  const option = p.getByRole("checkbox", {
    name: "Activer les raccourcis à une touche",
  });
  await p.locator(".brand").press("n");
  await p.locator(".repeat-paper").waitFor();
  await menu.press("Enter");
  await option.press("Space");
  assert.equal(await option.isChecked(), false);
  await p.keyboard.press("Escape");
  await p.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Menu et aide",
  );
  for (const id of ["registres", "geste", "apres", "pedale", "repetition"]) {
    await ready(p, "visite=premiere");
    const card = p.locator(`[data-lesson="${id}"]`);
    const name = await card.locator("strong").textContent();
    await card.press("Enter");
    await p.waitForFunction(
      (id) => document.activeElement?.dataset.course === id,
      id,
    );
    // Registers also has an initially empty live region for its recording.
    // The global status must announce the lesson which actually received focus.
    const active = await p.locator(".lab > [role=status]").textContent();
    assert.ok(name.trim());
    assert.equal(active.trim(), name.trim());
  }
  await ready(p, "parcours=pedale");
  for (const key of ["n", "o", "k", "p", "f"]) await main.press(key);
  assert.equal(
    await p.locator(".do-pedal").getAttribute("aria-pressed"),
    "false",
  );
  assert.equal(
    await p.locator(".do-key").getAttribute("aria-keyshortcuts"),
    null,
  );
  assert.equal(await p.locator(".lab").getAttribute("data-big"), "false");
  await p.locator(".do-pedal").press("Enter");
  assert.equal(
    await p.locator(".do-pedal").getAttribute("aria-pressed"),
    "true",
  );
  await menu.press("Enter");
  await option.press("Space");
  await p.keyboard.press("Escape");
  await p.locator(".skip").press("Enter");
  await p.waitForFunction(() =>
    document.activeElement?.hasAttribute("data-workspace"),
  );
  await p.keyboard.press("n");
  await p.locator("[data-mode=anatomie]").waitFor();
  await ready(p, "parcours=geste&phase=retour");
  await p.locator("#rail").press("n");
  assert.equal(await p.locator(".lab").getAttribute("data-mode"), "comprendre");
  await p.locator(".to-repeat").press("Enter");
  await p.locator(".repeat-paper .link").press("Enter");
  await p.waitForFunction(() => document.activeElement.matches(".to-repeat"));
  console.log("Absence WebGL, raccourcis, stockage, focus, retour au Geste OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
