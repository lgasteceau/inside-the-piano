import { launch, devices, pageFor } from "./browser.mjs";
import assert from "node:assert/strict";
const b = await launch(),
  errors = [],
  home = "http://127.0.0.1:5688/?selecteur=d2";
try {
  for (const k of ["pc", "small"]) {
    const p = await pageFor(
      b,
      { ...devices[k], dpr: 1 },
      errors,
      {},
      "http://127.0.0.1:5688/",
    );
    const ready = async () => p.waitForSelector("[data-ready=true]");
    await p.goto(home);
    await ready();
    await p.getByRole("button", { name: "Comprendre", exact: true }).click();
    await p.waitForSelector(".discovery");
    await p.locator("[data-lesson=apres]").press("Enter");
    await ready();
    await p.locator("[data-stop=cordes]").first().click();
    await p.keyboard.press("PageDown");
    await p.waitForURL(/phase=/);
    const url = p.url(),
      phase = new URL(url).searchParams.get("phase");
    console.log(k, url);
    await p.waitForTimeout(1100);
    assert(!p.url().includes("diagramme"));
    assert.equal(await p.locator(".stage canvas").count(), 1);
    await p.goto(`${home}&mode=comprendre`);
    await ready();
    assert.equal(new URL(p.url()).searchParams.get("phase"), phase);
    assert.equal(new URL(p.url()).searchParams.get("etape"), "cordes");
    await p.locator(".opener").click();
    await p.locator(".opener").click();
    assert.equal(await p.locator(".flyout").count(), 0);
    await p.goto(`${home}&mode=comprendre&simulation=6`);
    await p.waitForSelector(".discovery");
    await p.goto(`${home}&mode=anatomie&piece=strings&simulation=6`);
    await ready();
    await p.locator(".notice .cta").first().click();
    await p.waitForSelector(".opener");
    console.log("anatomie", p.url());
    assert.equal(new URL(p.url()).searchParams.get("etape"), "cordes");
    await p.goto(`${home}&mode=comprendre&visite=premiere&parcours=geste`);
    await ready();
    assert.equal(await p.locator(".opener").count(), 1);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  console.log(errors);
}
