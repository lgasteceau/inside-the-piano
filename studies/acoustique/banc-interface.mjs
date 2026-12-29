import assert from "node:assert/strict";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "./browser.mjs";
import { catalogueId, lab } from "./files.mjs";
import { serve } from "./serve.mjs";

// Le clic DOM n'inclut ni dalle tactile ni délai clavier. La trame graphique n'est pas le photon.
const sparse = process.argv.includes("--images-espacees");
const { origin, server } = await serve();
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 820 } });
  if (sparse)
    await p.addInitScript(() => {
      // Exercice de cadence uniquement. Retarder chaque rappel graphique
      // d'une image supplémentaire, sans ralentir Web Audio.
      const request = window.requestAnimationFrame.bind(window);
      const cancel = window.cancelAnimationFrame.bind(window);
      const waiting = new Map();
      window.requestAnimationFrame = (fn) => {
        const first = request(() => {
          waiting.set(
            first,
            request((t) => {
              waiting.delete(first);
              fn(t);
            }),
          );
        });
        return first;
      };
      window.cancelAnimationFrame = (id) => {
        cancel(waiting.get(id) ?? id);
        waiting.delete(id);
      };
    });
  await p.goto(origin);
  await p.locator("#prepare").click();
  await p.waitForFunction(() =>
    document.querySelector("#status").textContent.startsWith("Prêt"),
  );
  await p.locator("[data-kind=m4a]").click();
  await p.locator("#all").click();
  await p.waitForFunction(
    () => document.querySelectorAll(".note.playing").length === 4,
  );
  await p.locator("#stop").click();
  await p.evaluate(() => document.fonts.ready);
  const rows = await p.evaluate(async () => {
    const sleep = (t) => new Promise((r) => setTimeout(r, t));
    const { results } = await (await fetch("/mesures.json")).json();
    const resultsUi = [];
    const click = (sel) => document.querySelector(sel).click();
    let started;
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      started = {
        when: args[0],
        ctx: this.context,
        dispatch: performance.now(),
      };
      return play.apply(this, args);
    };
    try {
      for (let i = 0; i < 10; i++) {
        for (const kind of i % 2 === 0 ? ["flac", "m4a"] : ["m4a", "flac"]) {
          click(`[data-kind=${kind}]`);
          for (const key of ["A0", "C3", "C4", "A5"]) {
            await sleep(12);
            started = null;
            // Le test peut avoir réservé son rAF avant la mise à jour de la courbe.
            // Observer directement la mutation puis conserver la date du sondage suivant.
            let shown;
            const observer = new MutationObserver((records) => {
              if (
                shown === undefined &&
                records.some((r) =>
                  r.target.matches(".playhead[visibility=visible]"),
                )
              )
                shown = performance.now();
            });
            observer.observe(document.querySelector("#figure"), {
              subtree: true,
              attributes: true,
              attributeFilter: ["visibility"],
            });
            const requested = performance.now();
            click(`[data-key=${key}]`);
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (!started || !document.querySelector(".note.playing"))
              throw Error("La frappe n’est pas représentée.");
            const frame = performance.now() - requested;
            let polled = null;
            for (let f = 0; f < 10; f++) {
              if (document.querySelector(".playhead[visibility=visible]")) {
                polled = performance.now() - requested;
                break;
              }
              await new Promise((resolve) => requestAnimationFrame(resolve));
            }
            observer.disconnect();
            if (polled === null || shown === undefined)
              throw Error("Pas de repère de sortie.");
            const marker = shown - requested;
            await sleep(20);
            const { ctx, when, dispatch } = started;
            const { performanceTime, contextTime } = ctx.getOutputTimestamp();
            const id = `${key}-${kind}`;
            const onset = results[id].onset45;
            const output =
              performanceTime + (when - contextTime) * 1000 + onset - requested;
            resultsUi.push({
              id,
              dispatch: dispatch - requested,
              output,
              frame,
              delta: Math.abs(output - frame),
              marker,
              polled,
              sync: Math.abs(output - marker),
            });
            click("#stop");
          }
        }
      }
    } finally {
      AudioBufferSourceNode.prototype.start = play;
    }
    return resultsUi;
  });
  assert.equal(rows.length, 80);
  const totals = {};
  for (const kind of ["flac", "m4a"]) {
    const data = rows.filter((r) => r.id.endsWith(kind));
    totals[kind] = {};
    for (const k of [
      "dispatch",
      "output",
      "frame",
      "delta",
      "marker",
      "sync",
    ]) {
      const samples = data.map((r) => r[k]).sort((a, b) => a - b);
      totals[kind][k] = [
        (samples[19] + samples[20]) / 2,
        samples[37],
        samples.at(-1),
      ].map((n) => Math.round(n * 10) / 10);
    }
  }
  writeFileSync(
    join(lab, sparse ? "interface-espacee.json" : "interface.json"),
    `${JSON.stringify(
      { engine: browser.version(), catalogueId, sparse, totals, rows },
      null,
      2,
    )}\n`,
    { mode: 0o600 },
  );
  console.info(totals);
} finally {
  await browser.close();
  const done = once(server, "close");
  server.close();
  server.closeAllConnections();
  await done;
}
