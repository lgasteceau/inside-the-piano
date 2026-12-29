import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";

const reference = process.argv.includes("--reference");
const { server, origin, manifest } = await preview(
  0,
  reference ? "2.14.1" : false,
);
const output = new URL("../../build/revue2142/", import.meta.url);
await mkdir(output, { recursive: true });
try {
  const browser = await launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1366, height: 880 },
      reducedMotion: "reduce",
    });
    const sizes = [
      [1366, 880],
      [1321, 820],
      [1320, 820],
      [1280, 800],
      [1024, 768],
      [981, 600],
      [980, 600],
      [925, 768],
      [881, 700],
      [880, 700],
      [768, 1024],
      [686, 700],
      [685, 700],
      [461, 800],
      [390, 844],
      [320, 650],
      [560, 320],
      [568, 320],
      [570, 320],
      [640, 360],
      [667, 375],
      [844, 390],
    ];
    const rows = [];
    const shots = [];
    const failures = [];
    for (const mode of ["observer", "anatomie", "comprendre", "jouer"]) {
      await p.setViewportSize({ width: 1366, height: 880 });
      await p.goto(
        `${origin}/?mode=${mode}${mode === "comprendre" ? "&visite=premiere" : ""}`,
      );
      await p.waitForSelector(
        mode === "comprendre" ? "[data-lesson]" : ".lab[data-ready=true]",
      );
      if (!reference) {
        const current = p.locator(
          '.mast nav [aria-current="page"][aria-pressed=true]',
        );
        assert.equal(await current.count(), 1);
        assert.equal((await current.textContent()).toLowerCase(), mode);
      }
      await p.evaluate(() => document.fonts.ready);
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        const result = await p.evaluate(async (reference) => {
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
          const header = document.querySelector(".mast");
          const targets = [...header.querySelectorAll("button")].filter(
            (b) => b.offsetWidth,
          );
          const issues = targets
            .filter((b) => {
              const r = b.getBoundingClientRect();
              return (
                r.left < 0 ||
                r.right > innerWidth ||
                b.scrollWidth > b.clientWidth + 1 ||
                !b.contains(
                  document.elementFromPoint(
                    r.left + r.width / 2,
                    r.top + r.height / 2,
                  ),
                )
              );
            })
            .map((b) => b.textContent || b.title);
          const nav = [...header.querySelectorAll("nav button")].map((b) => {
            const r = b.getBoundingClientRect();
            return [r.left, r.top, r.width, r.height];
          });
          const frame = document.querySelector("iframe")?.contentDocument;
          if (!reference && header.querySelector(".rendering,.finish-toggle"))
            issues.push("Étude de rendu dans le bandeau");
          if (!reference && frame) {
            for (const control of frame.querySelectorAll(
              ".dock button,.dock label",
            )) {
              const rect = control.getBoundingClientRect();
              if (!rect.width) continue;
              if (
                rect.height < 44 ||
                rect.width < 44 ||
                control.scrollWidth > control.clientWidth + 1 ||
                !control.contains(
                  frame.elementFromPoint(
                    rect.x + rect.width / 2,
                    rect.y + rect.height / 2,
                  ),
                )
              )
                issues.push(control.id || control.textContent);
            }
          }
          const overflow = frame
            ? [
                frame.documentElement.scrollWidth -
                  frame.documentElement.clientWidth,
                frame.documentElement.scrollHeight -
                  frame.documentElement.clientHeight,
              ]
            : [];
          return { nav, issues, overflow };
        }, reference);
        const key = `${width}x${height}`;
        if (
          result.issues.length ||
          result.overflow[0] > 1 ||
          result.overflow[1] > 1
        )
          failures.push([mode, key, result.issues, result.overflow]);
        rows.push({ mode, key, ...result });
        if (width === 1366 || width === 390) {
          const h = await p
            .locator(".mast")
            .evaluate((m) => Math.ceil(m.getBoundingClientRect().bottom + 7));
          shots.push({
            mode,
            width,
            height: h,
            src: await p.screenshot({ clip: { x: 0, y: 0, width, height: h } }),
          });
        }
      }
    }
    const maxDelta = Math.max(
      ...rows.map((row) => {
        const first = rows.find((x) => x.key === row.key);
        return Math.max(
          ...row.nav.flat().map((n, i) => Math.abs(n - first.nav.flat()[i])),
        );
      }),
    );
    console.log(manifest.version, "maxDelta", maxDelta, "issues", failures);
    await writeFile(
      new URL(`header-${manifest.version}.json`, output),
      JSON.stringify({ maxDelta, failures, rows }),
    );
    for (const width of [1366, 390]) {
      const strips = shots.filter((s) => s.width === width);
      const board = await browser.newPage({
        viewport: { width, height: strips.reduce((h, s) => h + s.height, 0) },
      });
      await board.setContent(
        `<style>body{margin:0}img{display:block}</style>${strips.map((s) => `<img alt="${s.mode}" src="data:image/png;base64,${s.src.toString("base64")}">`).join("")}`,
      );
      await board.screenshot({
        path: fileURLToPath(
          new URL(`tabs-${manifest.version}-${width}.jpg`, output),
        ),
        quality: 86,
      });
      await board.close();
    }
    if (!reference) {
      assert.equal(maxDelta, 0);
      assert.deepEqual(failures, []);
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
