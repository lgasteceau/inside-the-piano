import { expect, test, type Locator, type Page } from "@playwright/test";

const panels = (page: Page) => page.locator("[data-anatomy-instrument]");
const modes = (page: Page) => page.getByRole("navigation", { name: "Mode du labo" });
const mode = (page: Page, name: string) => modes(page).getByRole("button", { name, exact: true });
const presentation = (page: Page, name: string) =>
  page.getByRole("group", { name: "Présentation" }).getByRole("button", { name: new RegExp(`${name}$`) });
const camera = (page: Page | Locator, name: string) =>
  page.getByRole("group", { name: "Commandes de vue" }).getByRole("button", { name, exact: true });
const system = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const part = (page: Page, family: string, name: string) => system(page, family).getByRole("button", { name, exact: true });

async function showAnatomy(page: Page) {
  await page.goto("/fr");
  await mode(page, "Anatomie").click();
  await expect(page.getByRole("heading", { name: "Anatomie de l’instrument" })).toBeVisible();
}

test("compare les deux silhouettes 3D et distingue les trois présentations", { tag: "@desktop" }, async ({ page }) => {
  await showAnatomy(page);
  await expect(panels(page)).toHaveCount(2);
  await expect(panels(page).locator("canvas")).toHaveCount(2);
  await expect(panels(page).locator("svg.anatomy-diagram")).toHaveCount(0);
  await expect(panels(page).first()).toContainText("1,46 × 0,99 × 1,51 m");
  await expect(panels(page).last()).toContainText("1,53 × 1,21 × 0,62 m");
  const canvases = panels(page).locator("canvas");
  const sizes = await canvases.evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return [rect.width, rect.height];
  }));
  expect(sizes[0]).toEqual(sizes[1]);

  for (const [label, value] of [["Ouvert", "open"], ["Éclaté", "exploded"], ["Fermé", "whole"]]) {
    const previous = await canvases.first().screenshot();
    await presentation(page, label).click();
    await expect(presentation(page, label)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".anatomy-workspace .instrument-grid")).toHaveAttribute("data-presentation", value);
    await expect.poll(async () => (await canvases.first().screenshot()).equals(previous)).toBe(false);
  }

  for (const name of ["Profil", "Dessus", "3/4"]) {
    const previous = await Promise.all((await canvases.all()).map((canvas) => canvas.screenshot()));
    await camera(page, name).click();
    await expect(camera(page, name)).toHaveAttribute("aria-pressed", "true");
    for (const [index, before] of previous.entries()) {
      await expect.poll(async () => (await canvases.nth(index).screenshot()).equals(before)).toBe(false);
    }
  }
  await camera(page, "Dessus").click();
  await camera(page, "Dessus").click();
  await expect(camera(page, "Dessus")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("KeyT");
  await expect(camera(page, "3/4")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("KeyT");
  await expect(camera(page, "Dessus")).toHaveAttribute("aria-pressed", "true");
  await camera(page, "Réinitialiser la vue").click();
  await expect(camera(page, "3/4")).toHaveAttribute("aria-pressed", "true");

  const upright = panels(page).last();
  const bounds = await upright.locator("canvas").boundingBox();
  if (!bounds) throw new Error("La scène du piano droit est hors écran");
  const x = bounds.x + bounds.width * 0.45;
  const y = bounds.y + bounds.height * 0.42;
  const cabinetMask = system(page, "Meuble");
  await cabinetMask.getByRole("button", { name: "Fantôme", exact: true }).click();
  await cabinetMask.getByRole("button", { name: "Visible", exact: true }).click();
  await page.mouse.click(x, y);
  await expect(upright.locator(".part-tag")).toHaveText("Panneau supérieur");
  await page.mouse.move(x, y + 36);
  await page.mouse.down();
  await page.mouse.move(x + 38, y + 36, { steps: 4 });
  await page.mouse.up();
  await expect(upright.locator(".part-tag")).toHaveText("Panneau supérieur");
  await page.getByRole("button", { name: "Réinitialiser la vue" }).click();

  await system(page, "Meuble").locator("summary").click();
  await part(page, "Meuble", "Panneau supérieur").click();
  await expect(panels(page).first().locator(".part-tag")).toHaveText("Couvercle");
  await expect(panels(page).last().locator(".part-tag")).toHaveText("Panneau supérieur");
});

test("préserve les calques et retrouve une pièce avec ou sans équivalent", { tag: "@mobile" }, async ({ page }) => {
  await showAnatomy(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await presentation(page, "Éclaté").tap();
  await camera(page, "Profil").tap();
  expect(await page.locator("html").evaluate((root) => root.scrollWidth === root.clientWidth)).toBe(true);
  const switchPiano = page.getByRole("group", { name: "Instrument" });
  const cabinet = system(page, "Meuble");
  await expect(panels(page)).toHaveCount(1);
  await expect(panels(page).locator("canvas")).toHaveCount(1);
  await cabinet.getByRole("button", { name: "Fantôme", exact: true }).tap();
  await cabinet.locator("summary").tap();
  await part(page, "Meuble", "Couvercle").tap();
  await switchPiano.getByRole("button", { name: "Piano droit", exact: true }).tap();
  await expect(panels(page).locator(".part-tag")).toHaveText("Panneau supérieur");
  await expect(presentation(page, "Éclaté")).toHaveAttribute("aria-pressed", "true");
  await expect(camera(page, "Profil")).toHaveAttribute("aria-pressed", "true");
  await expect(cabinet.getByRole("button", { name: "Fantôme", exact: true })).toHaveAttribute("aria-pressed", "true");

  await part(page, "Meuble", "Panneau inférieur").tap();
  await page.getByRole("button", { name: "Isoler", exact: true }).tap();
  await switchPiano.getByRole("button", { name: "Piano à queue", exact: true }).tap();
  await expect(panels(page).locator(".part-tag")).toHaveText("Meuble · Sans équivalent");
  await expect(panels(page).locator(".part-tag")).toHaveAttribute("data-counterpart", "false");
  await switchPiano.getByRole("button", { name: "Piano droit", exact: true }).tap();
  await expect(panels(page).locator(".part-tag")).toHaveText("Panneau inférieur");
  await page.getByRole("button", { name: "Quitter l’isolement" }).tap();
  await expect(cabinet.getByRole("button", { name: "Fantôme", exact: true })).toHaveAttribute("aria-pressed", "true");
  await cabinet.getByRole("button", { name: "Masqué", exact: true }).tap();
  await expect(panels(page).locator(".part-tag")).toContainText("Masqué");
  expect(await page.locator("html").evaluate((root) => root.scrollWidth === root.clientWidth)).toBe(true);
});

test("garde la pose des leçons lors d’une visite puis transmet une note à L’impulsion", async ({ page }) => {
  await page.goto("/fr");
  const step = page.getByRole("button", { name: "Pas à pas" });
  const slider = page.getByRole("slider", { name: "Progression mécanique" });
  const chapter = (number: number) => page.getByRole("button", { name: new RegExp(`^Chapitre ${number} ·`) });

  await chapter(3).click();
  await step.click();
  await slider.fill("0.5");
  await page.getByRole("button", { name: "Pédale forte", exact: true }).click();
  await mode(page, "Anatomie").click();
  const notes = page.getByRole("group", { name: "Notes repères" });
  for (const [register, note] of [["Grave", "La1"], ["Médium", "Do4"], ["Aigu", "Do7"]]) {
    const button = notes.getByRole("button", { name: `${register} ${note}` });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("list", { name: "Trajet de la vibration" })).toContainText(/Corde.*Chevalet.*Table d’harmonie/);
  }
  await expect(page.getByText("Cette note aiguë est dépourvue d’étouffoir.")).toBeVisible();
  await mode(page, "Mécanique").click();
  await expect(chapter(3)).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("button", { name: "Pédale forte", exact: true })).toHaveAttribute("aria-pressed", "true");
  await step.click();
  await expect(slider).toHaveValue("0.5");

  await mode(page, "Anatomie").click();
  await expect(notes.getByRole("button", { name: "Aigu Do7" })).toHaveAttribute("aria-pressed", "true");
  await system(page, "Clavier, mécanique et pédales").locator("summary").click();
  await part(page, "Clavier, mécanique et pédales", "Marteaux").click();
  await page.getByRole("button", { name: "Voir la mécanique", exact: true }).click();
  await expect(chapter(1)).toHaveAttribute("aria-current", "step");
  await expect(page.locator(".board-note")).toContainText("Do7");
  await expect(page.locator(".part-tag").first()).toHaveText("Marteau");
  await step.click();
  await expect(slider).toHaveValue("0");
});

test("conserve l’inspection et le trajet quand WebGL est indisponible", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return Reflect.apply(getContext, this, [type, ...args]);
      },
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await showAnatomy(page);
  await expect(panels(page).locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Schéma anatomique · Piano à queue" })).toBeVisible();
  const diagram = page.getByRole("img", { name: "Schéma anatomique · Piano à queue" });
  const overview = await diagram.getAttribute("viewBox");
  await camera(page, "Profil").click();
  await expect(camera(page, "Profil")).toHaveAttribute("aria-pressed", "true");
  await expect(diagram).not.toHaveAttribute("viewBox", overview ?? "");
  await camera(page, "Dessus").click();
  await expect(camera(page, "Dessus")).toHaveAttribute("aria-pressed", "true");
  await camera(page, "Réinitialiser la vue").click();
  await expect(diagram).toHaveAttribute("viewBox", overview ?? "");
  const outline = system(page, "Structure porteuse").locator("summary");
  await outline.focus();
  await page.keyboard.press("Enter");
  await part(page, "Structure porteuse", "Cadre en fonte").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Cadre en fonte", exact: true })).toBeVisible();
  await expect(presentation(page, "Ouvert")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Médium Do4" }).click();
  await expect(page.getByRole("list", { name: "Trajet de la vibration" }).locator('[data-active="true"]')).toHaveCount(3);
  await page.getByRole("button", { name: "Voir la mécanique" }).click();
  await expect(page.locator(".board-note")).toContainText("Do4");
});

test("joue un échantillon et montre successivement les trois étapes", { tag: "@desktop" }, async ({ page }) => {
  await showAnatomy(page);
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
      start.apply(this, args);
      // Tone uses tiny buffers internally. The Salamander sample contains the sustained piano recording.
      if (this.context instanceof AudioContext && this.buffer && this.buffer.duration > 1) {
        const html = document.documentElement;
        html.dataset.anatomySamples = String(Number(html.dataset.anatomySamples ?? 0) + 1);
      }
    };
  });

  const path = page.getByRole("list", { name: "Trajet de la vibration" });
  await path.evaluate((element) => {
    const stages = new Set<string>();
    const observer = new MutationObserver(() => {
      for (const stage of element.querySelectorAll('[data-active="true"]')) {
        stages.add(stage.textContent ?? "");
      }
      element.setAttribute("data-stages-observed", [...stages].join(" → "));
    });
    observer.observe(element, { attributeFilter: ["data-active"], subtree: true });
  });

  await page.getByRole("button", { name: "Grave La1" }).click();
  await expect(presentation(page, "Ouvert")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-anatomy-samples", "1");
  await expect(path).toHaveAttribute("data-stages-observed", "Corde → Chevalet → Table d’harmonie");
  await page.getByRole("button", { name: "Grave La1" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-anatomy-samples", "2");
});

test("garde les commandes clavier et le mouvement réduit dans le schéma de mécanique", { tag: "@desktop" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fr");
  const hammer = page.locator(".piano-diagram").first().getByRole("button", { name: "Marteau", exact: true });
  await hammer.focus();
  await expect(hammer).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-instrument="grand"] .part-tag')).toHaveText("Marteau");

  const firstTab = page.getByRole("tab").first();
  await firstTab.focus();
  expect(await firstTab.evaluate((button) => getComputedStyle(button).transitionDuration)).toBe("0s");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel")).toBeFocused();
});

test("plein écran, raccourcis et état partagé de l’Observatoire", { tag: "@desktop" }, async ({ page }) => {
  await showAnatomy(page);
  const slider = page.getByRole("slider", { name: "Éclatement" });
  await slider.fill("48");
  await camera(page, "Profil").click();
  const entry = panels(page).last().getByRole("button", { name: /Ouvrir l’observatoire/ });
  await entry.click();
  const observatory = page.getByRole("dialog", { name: "Observatoire" });
  await expect(observatory).toBeVisible();
  expect(await observatory.evaluate((element) => element.matches(":modal"))).toBe(true);
  const exit = observatory.getByRole("button", { name: "Quitter l’observatoire" });
  await expect(exit).toBeFocused();
  await entry.evaluate((button: HTMLButtonElement) => button.focus());
  await expect(exit).toBeFocused();
  expect(await page.locator("html").evaluate((root) => getComputedStyle(root).overflow)).toBe("hidden");
  await expect(page.locator("canvas")).toHaveCount(1);
  const viewport = page.viewportSize();
  expect(viewport).toBeTruthy();
  await expect.poll(() => observatory.locator("canvas").boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await expect(observatory.getByRole("button", { name: "Piano droit", exact: true })).toHaveAttribute("aria-pressed", "true");
  const focusSlider = observatory.getByRole("slider", { name: "Éclatement" });
  await expect(focusSlider).toHaveValue("48");
  await expect(camera(observatory, "Profil")).toHaveAttribute("aria-pressed", "true");

  const layers = observatory.getByRole("group", { name: "Systèmes" });
  await expect(layers.getByRole("button")).toHaveCount(5);
  await layers.getByRole("button", { name: "Cordes · Visible" }).click();
  await layers.getByRole("button", { name: "Cordes · Fantôme" }).click();
  await expect(layers.getByRole("button", { name: "Cordes · Masqué" })).toBeVisible();

  await focusSlider.fill("76");
  await observatory.getByRole("button", { name: "Piano à queue", exact: true }).click();
  await expect(camera(observatory, "Profil")).toHaveAttribute("aria-pressed", "true");
  await expect(focusSlider).toHaveValue("76");
  await expect(layers.getByRole("button", { name: "Cordes · Masqué" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.keyboard.press("KeyT");
  await expect(camera(observatory, "Dessus")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(observatory).toHaveCount(0);
  await expect(entry).toBeFocused();
  await expect(slider).toHaveValue("76");
  await expect(camera(page, "Dessus")).toHaveAttribute("aria-pressed", "true");
  await expect(system(page, "Cordes").getByRole("button", { name: "Masqué" })).toHaveAttribute("aria-pressed", "true");

  await slider.focus();
  await page.keyboard.press("KeyF");
  await expect(observatory).toHaveCount(0);
  await entry.focus();
  await page.keyboard.press("KeyF");
  await expect(observatory.getByRole("button", { name: "Piano à queue", exact: true })).toHaveAttribute("aria-pressed", "true");
  await exit.click();
  await expect(entry).toBeFocused();
});

test("HUD anglais en portrait étroit, schéma et trajet de vibration", { tag: "@mobile" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/en");
  await page.getByRole("button", { name: "Anatomy", exact: true }).tap();
  await page.getByRole("button", { name: /Open observatory/ }).tap();
  const observatory = page.getByRole("dialog", { name: "Observatory" });
  await expect(observatory.getByRole("img", { name: /Anatomy diagram/ })).toBeVisible();
  await expect(observatory.getByRole("slider", { name: "Exploded view" })).toHaveValue("0");
  await observatory.getByRole("button", { name: "Low A1" }).tap();
  await expect(observatory.getByRole("slider", { name: "Exploded view" })).toHaveValue("25");
  const path = observatory.getByRole("list", { name: "Vibration path" });
  await expect(path.locator('[data-active="true"]')).toHaveCount(3);
  await observatory.getByRole("button", { name: "Middle C4" }).tap();
  await observatory.getByRole("button", { name: "High C7" }).tap();
  await expect(observatory.getByRole("button", { name: "High C7" })).toHaveAttribute("aria-pressed", "true");
  await observatory.getByRole("button", { name: "100% Exploded" }).tap();
  await expect(observatory.getByRole("slider")).toHaveValue("100");
  await observatory.getByRole("button", { name: /Upright/ }).tap();
  await expect(observatory.getByRole("img", { name: /Upright/ })).toBeVisible();
  await expect(observatory.getByRole("slider")).toHaveValue("100");
  expect(await observatory.evaluate((root) => root.scrollWidth === root.clientWidth)).toBe(true);
  const hud = observatory.locator(".observatory-controls");
  expect(await hud.evaluate((root) => root.scrollWidth === root.clientWidth)).toBe(true);
  await observatory.getByRole("button", { name: "Exit observatory" }).tap();
  await expect(observatory).toHaveCount(0);
  await expect(page.getByRole("slider", { name: "Exploded view" })).toHaveValue("100");
});
