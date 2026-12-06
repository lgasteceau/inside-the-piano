import { expect, test as base, type Locator, type Page } from "@playwright/test";

const test = base.extend<{ browserHealth: undefined }>({
  browserHealth: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    page.on("requestfailed", (request) => {
      const error = request.failure()?.errorText;
      if (error !== "net::ERR_ABORTED") errors.push(`${error} ${request.url()}`);
    });

    await page.addInitScript(() => {
      document.addEventListener("webglcontextcreationerror", () => {
        console.error("Échec de création du contexte WebGL");
      }, true);
      document.addEventListener("webglcontextlost", (event) => {
        if (event.target instanceof HTMLCanvasElement && event.target.isConnected) {
          console.error("Perte du contexte WebGL de la planche");
        }
      }, true);
    });

    await use(undefined);
    expect(errors).toEqual([]);
  }, { auto: true }],
});

const chapter = (page: Page, number: number) =>
  page.getByRole("navigation", { name: "Chapitres" }).getByRole("button", { name: new RegExp(`^Chapitre ${number} ·`) });

const phaseSlider = (page: Page) => page.getByRole("slider", { name: "Progression mécanique" });
const play = (page: Page) => page.getByRole("button", { name: "Jouer la note" });

async function expectCanvas(page: Page, count: number) {
  const canvases = page.locator(".instrument-viewport canvas");
  await expect(canvases).toHaveCount(count);
  for (const canvas of await canvases.all()) {
    await expect(canvas).toBeVisible();
    expect(await canvas.evaluate((element: HTMLCanvasElement) =>
      element.getContext("webgl2")?.isContextLost())).toBe(false);
  }
  await expect(page.getByText("Schéma", { exact: true })).toHaveCount(0);
}

async function expectNoOverflow(locator: Locator) {
  await expect.poll(() => locator.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Inside the Piano" })).toBeVisible();
  await expectCanvas(page, testInfo.project.name === "Desktop" ? 2 : 1);
});

test("charge les neuf échantillons, manipule les phases et parcourt les quatre chapitres", async ({ page, request }, testInfo) => {
  const canvasCount = testInfo.project.name === "Desktop" ? 2 : 1;
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
      start.apply(this, args);
      if (this.context instanceof AudioContext && this.buffer) {
        document.documentElement.dataset.samplePlayed = "true";
      }
    };
  });
  const manifestResponse = await request.get("/piano-samples.json");
  await expect(manifestResponse).toBeOK();
  expect(manifestResponse.headers()["content-type"]).toContain("application/json");
  const manifest: { baseUrl: string; urls: Record<string, string> } = await manifestResponse.json();
  expect(manifest.baseUrl).toMatch(/^\/(?!\/)/);
  const files = Object.values(manifest.urls);
  expect(new Set(files).size).toBe(9);
  const samples = files.map((name) => page.waitForResponse(new URL(manifest.baseUrl + name, page.url()).href));

  await expect(chapter(page, 1)).toHaveAttribute("aria-current", "step");
  await play(page).click();
  await expect(page.getByRole("button", { name: "Lecture…" })).toBeDisabled();
  for (const response of await Promise.all(samples)) {
    expect(response.status(), response.url()).toBe(200);
    expect(response.headers()["content-type"]).toContain("audio/mpeg");
    expect((await response.body()).byteLength).toBeGreaterThan(0);
  }
  await expect(play(page)).toBeEnabled();
  await expect(page.locator("html")).toHaveAttribute("data-sample-played", "true");
  await expect(page.getByText(/Les échantillons audio sont indisponibles/)).toHaveCount(0);

  await page.getByRole("button", { name: "Pas à pas" }).click();
  const slider = phaseSlider(page);
  await expect(slider).toHaveValue("1");
  const inspector = page.getByRole("complementary", { name: "Inspecteur pédagogique" });
  await inspector.getByRole("tab", { name: "Mécanisme" }).click();
  for (const [value, label] of [["0", "Repos"], ["0.5", "Frappe"], ["1", "Relâchement complet"]]) {
    await slider.fill(value);
    await expect(slider).toHaveValue(value);
    await expect(inspector.locator('li[aria-current="step"]')).toContainText(label);
  }

  for (const number of [2, 3, 4]) {
    await chapter(page, number).click();
    await expect(chapter(page, number)).toHaveAttribute("aria-current", "step");
    await expectCanvas(page, canvasCount);

    if (number === 3) {
      await slider.fill("1");
      const sustain = page.getByRole("button", { name: "Pédale forte" });
      await expect(inspector.getByText("Cordes étouffées")).toBeVisible();
      await sustain.click();
      await expect(sustain).toHaveAttribute("aria-pressed", "true");
      await expect(inspector.getByText("Cordes libres")).toBeVisible();
      await sustain.click();
      await expect(sustain).toHaveAttribute("aria-pressed", "false");
      await expect(inspector.getByText("Cordes étouffées")).toBeVisible();
    }

    if (number === 4) {
      await slider.fill("0.79");
      await expect(inspector.getByText("Réarmé", { exact: true })).toBeVisible();
      await expect(inspector.getByText("Non réarmé", { exact: true })).toBeVisible();
      const soft = page.getByRole("button", { name: "Pédale douce" });
      await expect(inspector.getByText("Pédale douce relâchée")).toBeVisible();
      await soft.click();
      await expect(soft).toHaveAttribute("aria-pressed", "true");
      await expect(inspector.getByText(/Pédale douce enfoncée.*Mécanique décalée.*marteaux rapprochés/)).toBeVisible();
      await soft.click();
      await expect(soft).toHaveAttribute("aria-pressed", "false");
      await expect(inspector.getByText("Pédale douce relâchée")).toBeVisible();
    }
  }
});

test.describe("Desktop", { tag: "@desktop" }, () => {
  test("bascule les vues, actionne la coupe et répond aux raccourcis", async ({ page }) => {
    const views = page.getByRole("group", { name: "Commandes de vue" });
    const canvas = page.locator('[data-instrument="grand"] canvas');
    const preset = (name: string) => views.getByRole("button", { name, exact: true });

    async function expectRenderedChange(action: () => Promise<void>) {
      const previous = await canvas.screenshot();
      await action();
      await expect.poll(async () => (await canvas.screenshot()).equals(previous)).toBe(false);
    }

    for (const name of ["Profil", "Dessus", "3/4"]) {
      await expectRenderedChange(() => preset(name).click());
      await expect(preset(name)).toHaveAttribute("aria-pressed", "true");
    }
    await preset("Profil").click();
    await expectRenderedChange(() => preset("Réinitialiser la vue").click());
    await expect(preset("3/4")).toHaveAttribute("aria-pressed", "true");

    const cutaway = preset("Coupe");
    await expect(cutaway).toHaveAttribute("aria-pressed", "true");
    await expectRenderedChange(() => cutaway.click());
    await expect(cutaway).toHaveAttribute("aria-pressed", "false");

    const shortcuts = page.locator(".camera-shortcuts");
    await expect(shortcuts).toContainText("Z Q S D");
    for (const key of ["ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ"]) {
      // Playwright émet des codes physiques QWERTY : KeyW / KeyA correspondent à Z / Q en AZERTY.
      await expectRenderedChange(() => page.keyboard.press(key));
    }

    await page.keyboard.press("KeyT");
    await expect(preset("Dessus")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("KeyT");
    await expect(preset("3/4")).toHaveAttribute("aria-pressed", "true");
    await preset("Profil").click();
    await page.keyboard.press("KeyR");
    await expect(preset("3/4")).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("heading", { name: "Inside the Piano" }).click();
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: "Lecture…" })).toBeDisabled();
    await expect(play(page)).toBeEnabled();
  });

  test("persiste les réglages et applique un raccourci personnalisé KeyZ", async ({ page }) => {
    const settings = page.getByRole("button", { name: "Réglages", exact: true });
    const dialog = page.getByRole("dialog", { name: "Réglages" });
    const radio = (name: string) => dialog.getByRole("radio", { name, exact: true });

    await settings.click();
    await expect(dialog).toBeVisible();
    await expect(radio("AZERTY")).toBeChecked();
    await expect(radio("Orbite")).toBeChecked();
    await radio("AZERTY").focus();
    await page.keyboard.press("ArrowRight");
    await expect(radio("QWERTY")).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await expect(radio("AZERTY")).toBeChecked();
    for (const name of ["QWERTY", "Translation", "0,25×"]) {
      await radio(name).click();
      await expect(radio(name)).toBeChecked();
    }

    await dialog.getByText("Personnaliser les raccourcis").click();
    const rebind = dialog.getByRole("button", { name: "Modifier le raccourci Translation vers le haut" });
    await rebind.click();
    await page.keyboard.press("KeyZ");
    await expect(rebind).toHaveText("Z");

    await page.reload();
    await expectCanvas(page, 2);
    await settings.click();
    for (const name of ["QWERTY", "Translation", "0,25×"]) {
      await expect(radio(name)).toBeChecked();
    }
    await dialog.getByText("Personnaliser les raccourcis").click();
    await expect(rebind).toHaveText("Z");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();

    const canvas = page.locator('[data-instrument="grand"] canvas');
    const previous = await canvas.screenshot();
    await page.keyboard.press("KeyZ");
    await expect.poll(async () => (await canvas.screenshot()).equals(previous)).toBe(false);
  });
});

test.describe("Mobile Portrait", { tag: "@mobile" }, () => {
  for (const gesture of ["orbite", "pincement", "translation"] as const) {
    test(`manipule la caméra au toucher dès le premier geste (${gesture})`, async ({ page, context }) => {
      const touch = await context.newCDPSession(page);
      const canvas = page.locator(".instrument-viewport canvas");
      const initialView = await canvas.screenshot();
      const bounds = await canvas.boundingBox();
      if (!bounds) throw new Error("La planche 3D est hors écran");
      const x = Math.round(bounds.x + bounds.width * 0.4);
      const y = Math.round(bounds.y + bounds.height * 0.4);
      function touchPoints(offset: number) {
        if (gesture === "orbite") return [{ x: x - 40 + offset, y, id: 0 }];
        const leftOffset = gesture === "pincement" ? -offset : offset;
        return [{ x: x - 35 + leftOffset, y, id: 0 }, { x: x + 35 + offset, y, id: 1 }];
      }

      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: touchPoints(0) });
      try {
        for (const offset of [15, 30, 45]) {
          await touch.send("Input.dispatchTouchEvent", {
            type: "touchMove", touchPoints: touchPoints(offset),
          });
        }
        await expect.poll(async () => (await canvas.screenshot()).equals(initialView),
          { message: "Le rendu doit refléter le mouvement de caméra pendant le geste" }).toBe(false);
      } finally {
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      }
    });
  }

  test("garde le défilement tactile depuis l’en-tête", async ({ page, context }) => {
    const heading = page.getByRole("heading", { name: "L’impulsion", exact: true });
    const bounds = await heading.boundingBox();
    if (!bounds) throw new Error("L’en-tête est hors écran");
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height / 2);
    const touch = await context.newCDPSession(page);

    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    try {
      for (const offset of [20, 40, 60]) {
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchMove", touchPoints: [{ x, y: y - offset }],
        });
      }
    } finally {
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test("conserve le contexte en changeant de piano et ferme les réglages sans débordement", async ({ page }) => {
    await chapter(page, 2).tap();
    await page.getByRole("button", { name: /^Aigu/ }).tap();
    await page.getByRole("button", { name: "Pas à pas" }).tap();
    await phaseSlider(page).fill("0.5");
    await page.getByRole("tab", { name: "Pièces" }).tap();
    const piece = page.getByRole("tabpanel").getByRole("button", { name: "Cordes", exact: true });
    await piece.tap();

    const note = page.locator(".board-note");
    await expect(note).toContainText("Do6");
    for (const [name, instrument] of [["Piano droit", "upright"], ["Piano à queue", "grand"]]) {
      const button = page.getByRole("button", { name, exact: true });
      await button.tap();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expectCanvas(page, 1);
      await expect(page.locator(`[data-instrument="${instrument}"] .part-tag`)).toHaveText("Cordes");
      await expect(chapter(page, 2)).toHaveAttribute("aria-current", "step");
      await expect(phaseSlider(page)).toHaveValue("0.5");
      await expect(note).toContainText("Do6");
      await expect(piece).toHaveAttribute("aria-pressed", "true");
      await expectNoOverflow(page.locator("html"));
    }

    const settings = page.getByRole("button", { name: "Réglages", exact: true });
    const dialog = page.getByRole("dialog", { name: "Réglages" });
    await settings.tap();
    await expect(dialog).toBeVisible();
    await expectNoOverflow(page.locator("html"));
    await expectNoOverflow(dialog);
    await dialog.getByText("Personnaliser les raccourcis").tap();
    await expectNoOverflow(dialog.locator(".settings-body"));
    await dialog.getByRole("button", { name: "Fermer les réglages" }).tap();
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();
    await expectNoOverflow(page.locator("html"));
  });
});

test("follows a French browser on the home page", { tag: "@desktop" }, async ({ page }) => {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { name: "L’impulsion" })).toBeVisible();
  await expect(page.locator("title")).toHaveCount(1);
  await expect(page).toHaveTitle("Inside the Piano — Laboratoire mécanique");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Explorez en 3D la mécanique du piano à queue et du piano droit, du geste à la vibration.",
  );
});

test.describe("Unsupported browser language", () => {
  test.use({ locale: "de-DE" });

  test("falls back to English on the home page", { tag: "@desktop" }, async ({ page }) => {
    expect(await page.evaluate(() => navigator.languages)).toEqual(["de-DE"]);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "From key to hammer" })).toBeVisible();
    await expect(page).toHaveTitle("Inside the Piano — Piano Mechanics Lab");
  });
});

test.describe("Bilinguisme", () => {
  test.use({ locale: "en-GB" });

  test("détecte l’anglais puis conserve la sélection FR et EN", async ({ page }) => {
    const english = page.getByRole("button", { name: "English", exact: true });
    const french = page.getByRole("button", { name: "Français", exact: true });

    await expect(english).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "From key to hammer" })).toBeVisible();
    await expect(page.getByRole("group", { name: "View controls" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Settings", exact: true })).toBeVisible();
    await expectNoOverflow(page.locator("html"));

    await page.getByRole("tab", { name: "Parts" }).click();
    await page.getByRole("button", { name: "Wippen", exact: true }).click();
    await page.getByRole("button", { name: "Step by step" }).click();
    await page.getByRole("slider", { name: "Action progress" }).fill("0.5");

    await french.click();
    await expect(page).toHaveURL(/\/fr$/);
    await expect(french).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page).toHaveTitle("Inside the Piano — Laboratoire mécanique");
    await expect(page.locator("title")).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.getByRole("slider", { name: "Progression mécanique" })).toHaveValue("0.5");
    await expect(page.getByRole("button", { name: "Chevalet de mécanique", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(page.getByRole("heading", { name: "L’impulsion" })).toBeVisible();
    await expect(french).toHaveAttribute("aria-pressed", "true");

    await page.goto("/en");
    await expect(english).toHaveAttribute("aria-pressed", "true");
    await page.goto("/");
    await expect(french).toHaveAttribute("aria-pressed", "true");

    await english.click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page).toHaveTitle("Inside the Piano — Piano Mechanics Lab");
    await expect(page.locator("title")).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await page.reload();
    await expect(page.getByRole("heading", { name: "From key to hammer" })).toBeVisible();
    await expect(english).toHaveAttribute("aria-pressed", "true");
    await page.goto("/fr");
    await expect(french).toHaveAttribute("aria-pressed", "true");
    await page.goto("/");
    await expect(english).toHaveAttribute("aria-pressed", "true");
  });
});
