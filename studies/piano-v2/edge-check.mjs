import { launch, devices, pageFor, navigate, settle } from "./browser.mjs";
import assert from "node:assert/strict";
// Test the rendered frame before WebGL clears the drawing buffer. Reading back
// pixels stalls the GPU, so these checks are deliberately separate from timing.
const errors = [];
const b = await launch();
try {
  for (const kind of (process.env.PIANO_LAYOUT || "pc,tablet,mobile").split(
    ",",
  )) {
    const p = await pageFor(b, { ...devices[kind], dpr: 1 }, errors);
    await navigate(p);
    await p.evaluate(() => {
      const c = document.querySelector(".stage canvas"),
        d = document.createElement("canvas"),
        ctx = d.getContext("2d", { willReadFrequently: true });
      d.width = c.width;
      d.height = c.height;
      window.edges = [];
      window.pianoVisit.api.rendered = () => {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, d.width, d.height);
        ctx.drawImage(c, 0, 0);
        const w = d.width,
          h = d.height,
          r = [];
        for (const rect of [
          [0, 0, w, 2],
          [0, h - 2, w, 2],
          [0, 0, 2, h],
          [w - 2, 0, 2, h],
        ]) {
          const a = ctx.getImageData(...rect).data;
          let n = 0;
          for (let i = 0; i < a.length; i += 4)
            if (a[i] < 175 && a[i + 1] < 175 && a[i + 2] < 175) n++;
          r.push(n);
        }
        window.edges.push(r);
      };
    });
    let prev = "ouvert";
    for (const id of [
      "ferme",
      "ouvert",
      "demonte",
      "ouvert",
      "eclate",
      "demonte",
      "ferme",
      "eclate",
      "ferme",
      "demonte",
      "eclate",
      "ouvert",
    ]) {
      await p.evaluate((id) => {
        window.edges = [];
        window.pianoVisit.configure(id);
      }, id);
      await settle(p);
      const edges = await p.evaluate(() => window.edges);
      console.log(
        kind,
        prev,
        id,
        edges.length,
        [0, 1, 2, 3].map((i) => edges.filter((v) => v[i] > 0).length),
      );
      assert.ok(edges.length > 1);
      assert.ok(
        edges.every((row) => row.every((n) => n === 0)),
        kind + " " + prev + " " + id,
      );
      prev = id;
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
