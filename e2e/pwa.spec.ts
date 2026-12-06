import { expect, test } from "@playwright/test";
import samples from "../public/piano-samples.json";

test("publie le manifeste et le service worker de production", { tag: "@desktop" }, async ({ request }) => {
  const [manifest, worker] = await Promise.all([
    request.get("/manifest.webmanifest"),
    request.get("/sw.js"),
  ]);
  await expect(manifest).toBeOK();
  await expect(worker).toBeOK();
  expect(await manifest.json()).toMatchObject({
    name: "Inside the Piano",
    short_name: "Inside Piano",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f0e9",
    theme_color: "#f3f0e9",
    icons: [
      { sizes: "192x192", type: "image/png" },
      { sizes: "512x512", type: "image/png" },
      { sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });
  expect(worker.headers()["content-type"]).toMatch(/javascript/);
  expect(worker.headers()["cache-control"]).toContain("no-cache");
});

test("démarre hors ligne, change de langue et joue avec les neuf échantillons", async ({ page, context }) => {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe("activated");

  await context.setOffline(true);
  const offline = await context.newPage();
  const errors: string[] = [];
  offline.on("pageerror", (error) => errors.push(error.message));
  offline.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await offline.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.context instanceof AudioContext && this.buffer) {
        document.documentElement.dataset.samplePlayed = "true";
      }
    };
  });

  const response = await offline.goto("/");
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(offline.getByRole("heading", { name: "L’impulsion" })).toBeVisible();
  await expect(offline.locator(".instrument-viewport canvas")).not.toHaveCount(0);

  await offline.getByRole("button", { name: "Pas à pas" }).click();
  await offline.getByRole("slider", { name: "Progression mécanique" }).fill("0.3");
  await offline.getByRole("button", { name: "English", exact: true }).click();
  await expect(offline).toHaveURL(/\/en$/);
  await expect(offline.locator("html")).toHaveAttribute("lang", "en");
  await expect(offline.getByRole("slider", { name: "Action progress" })).toHaveValue("0.3");

  const manifest = await offline.evaluate(async () => (await fetch("/piano-samples.json")).json());
  expect(manifest).toEqual(samples);
  const sampleResponses = Object.values(samples.urls).map((file) =>
    offline.waitForResponse((response) => new URL(response.url()).pathname === samples.baseUrl + file));
  await offline.getByRole("button", { name: "Play the note", exact: true }).click();

  for (const sample of await Promise.all(sampleResponses)) {
    expect(sample.status()).toBe(200);
    expect(sample.fromServiceWorker()).toBe(true);
  }
  await expect(offline.locator("html")).toHaveAttribute("data-sample-played", "true");
  await expect(offline.getByRole("button", { name: "Play the note", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);

  const english = await offline.reload();
  expect(english?.fromServiceWorker()).toBe(true);
  await expect(offline.getByRole("heading", { name: "From key to hammer" })).toBeVisible();
  await offline.getByRole("button", { name: "Anatomy", exact: true }).click();
  await expect(offline.getByRole("heading", { name: "Instrument anatomy" })).toBeVisible();
  await expect(offline.locator("[data-anatomy-instrument] canvas")).not.toHaveCount(0);
  await offline.getByRole("button", { name: "Open", exact: true }).click();
  await expect(offline.getByRole("button", { name: "Open", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
