import assert from "node:assert/strict";
import { launch, pageFor, home } from "./browser.mjs";
const browser = await launch();
try {
  for (const origin of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["http://127.0.0.1:5699/", home]) {
    const errors = [];
    const p = await pageFor(
      browser,
      { width: 1440, height: 900 },
      errors,
      { reducedMotion: "reduce" },
      origin,
    );
    const cdp = await p.context().newCDPSession(p);
    await p.addInitScript(() => {
      const refs = [],
        seen = new WeakSet();
      const proto = HTMLCanvasElement.prototype,
        get = proto.getContext;
      proto.getContext = function (...args) {
        const gl = get.apply(this, args);
        if (gl instanceof WebGL2RenderingContext && !seen.has(gl)) {
          refs.push(new WeakRef(gl));
          seen.add(gl);
        }
        return gl;
      };
      window.resources = () => [
        refs.length,
        refs.filter((r) => r.deref() && !r.deref().isContextLost()).length,
        document.querySelectorAll("canvas").length,
        performance.getEntriesByType("resource").length,
      ];
    });
    const menu = async (id) => {
      await p.locator(".heading .opener").click();
      await p.locator(`[data-lesson="${id}"]:visible`).click();
      await p.locator(`.heading .opener[data-course="${id}"]`).waitFor();
      await p
        .locator('[data-ready="true"] canvas')
        .first()
        .waitFor({ state: "attached" });
      if (id === "repetition") await p.locator("#go").waitFor();
      if (id === "registres")
        await p.locator(".drawing canvas").first().waitFor();
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    };
    await p.goto(`${origin}?inspect&mode=comprendre&parcours=geste`);
    await p.locator('[data-ready="true"] canvas').first().waitFor();
    for (let i = -2; i <= 30; i++) {
      for (const id of ["apres", "pedale", "registres", "repetition", "geste"])
        await menu(id);
      if (i >= 0 && i % 5 === 0) {
        await p.waitForTimeout(1200);
        await cdp.send("HeapProfiler.collectGarbage");
        await cdp.send("HeapProfiler.collectGarbage");
        const { usedSize, backingStorageSize } = await cdp.send(
          "Runtime.getHeapUsage",
        );
        const counters = await p.evaluate(() => window.resources());
        const snapshot = () =>
          p.evaluate(() => {
            const { frame, memory } = window.pianoVisit.api.read();
            return { frame, memory };
          });
        const before = await snapshot();
        await p.waitForTimeout(300);
        assert.deepEqual(await snapshot(), before, "Rendu continu au repos");
        assert.deepEqual(counters.slice(1, 3), [1, 1]);
        console.log(
          origin,
          i,
          Math.round(usedSize / 1024),
          Math.round(backingStorageSize / 1024),
          await cdp.send("Memory.getDOMCounters"),
          counters,
          before.memory,
        );
      }
      assert.deepEqual(errors, []);
    }
    await p.close();
  }
} finally {
  await browser.close();
}
