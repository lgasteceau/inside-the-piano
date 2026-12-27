import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { launch } from "./browser.mjs";
import { catalogueId, entries, report, verified } from "./files.mjs";
import { budget } from "./player.mjs";
import { serve } from "./serve.mjs";

const {
  results,
  stress,
  catalogueId: observedId,
} = JSON.parse(readFileSync(report));
assert.equal(observedId, catalogueId);
for (const kind of ["flac", "m4a"]) {
  const block = stress[kind];
  for (const n of [1, 2, 4, 8, 16, 32]) {
    assert.ok(block[n].peak < 0 && block[n].peak > -60);
    assert.ok(block[n].delta < 1e-5);
  }
}
assert.equal(entries.length, 9);
const peakSum = { flac: 0, m4a: 0 };
for (const entry of entries) {
  verified(entry);
  const a = results[entry.id];
  assert.equal(a.rate, 48000);
  assert.equal(a.pcm, a.frames * 8);
  assert.ok(a.onset45 >= 0 && a.onset45 <= a.onset35 && a.onset35 < 150);
  assert.ok(a.peak < 0 && a.drop > 0);
  assert.ok(a.near && a.near.hz > 0);
  assert.equal(a.stereo.length, 2);
  assert.ok(
    a.stereo.every((ch) => ch.onset45 >= 0 && ch.onset45 <= ch.onset35),
  );
  assert.ok(a.endRms < a.peakRms);
  if (a.regular)
    assert.ok(a.regular.start >= a.onset35 && a.regular.end > a.regular.start);
  if (entry.kind === "m4a") {
    const reference = entries.find(
      (e) => e.midi === entry.midi && e.kind === "flac",
    );
    assert.equal(entry.from, reference.sha256);
    assert.ok(Math.abs(a.relative.ms) <= 5 && a.relative.rho > 0.98);
    assert.ok(Math.abs(a.rightRelative.ms) <= 5 && a.rightRelative.rho > 0.98);
    assert.equal(a.frames, results[reference.id].frames);
  }
  if (entry.kind !== "mp3") peakSum[entry.kind] += 10 ** (a.peak / 20);
}
const bytes = (kind) =>
  entries.filter((e) => e.kind === kind).reduce((s, e) => s + e.bytes, 0);
const pcm = (ids) => ids.reduce((sum, id) => sum + results[id].pcm, 0);
assert.equal(bytes("flac"), 7311153);
assert.ok(bytes("m4a") < 1000000);
assert.ok(Math.max(...Object.values(peakSum)) * 0.6 < 1);
assert.ok(pcm(Object.keys(results)) < budget);
console.info(
  "9 empreintes, 4 filiations, trames, seuils et marges des deux lots vérifiés.",
);
const browser = await launch();
const { server, origin } = await serve();
const errors = [];
const devices = [
  [1366, 820, false],
  [1024, 768, true],
  [390, 844, true],
  [320, 650, true],
];
try {
  const header = await fetch(origin, { method: "HEAD" });
  assert.match(header.headers.get("x-robots-tag"), /noindex/);
  assert.equal((await fetch(`${origin}prises/inconnu.flac`)).status, 404);
  assert.equal(
    (
      await fetch(`${origin}prises/A0v8.flac`, {
        headers: { origin: "https://example.org" },
      })
    ).status,
    403,
  );
  assert.equal(
    (await fetch(`${origin}app.mjs`, { method: "POST" })).status,
    405,
  );
  for (const [width, height, touch] of devices) {
    const p = await browser.newPage({
      viewport: { width, height },
      locale: "fr-FR",
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: width <= 390 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(5000);
    const requests = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith(origin)) errors.push(r.url());
      if (r.url().includes("/prises/"))
        requests.push(r.url().split("/").at(-1));
    });
    await p.addInitScript(() => {
      const stats = { starts: [], live: 0, max: 0, contexts: [], decodes: 0 };
      globalThis.probe = stats;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        stats.starts.push([
          args[0],
          this.playbackRate.value,
          this.buffer.length,
        ]);
        stats.live++;
        stats.max = Math.max(stats.live, stats.max);
        this.addEventListener("ended", () => stats.live--, { once: true });
        return start.apply(this, args);
      };
      const Native = AudioContext;
      globalThis.AudioContext = class extends Native {
        constructor(...args) {
          super(...args);
          stats.contexts.push(this);
        }
        decodeAudioData(...args) {
          stats.decodes++;
          if (stats.failDecode) {
            stats.failDecode = false;
            return Promise.reject(new DOMException("Test", "EncodingError"));
          }
          if (stats.holdDecode) {
            stats.holdDecode = false;
            return super.decodeAudioData(...args).then(
              (data) =>
                new Promise((resolve) => {
                  stats.allowDecode = () => resolve(data);
                }),
            );
          }
          stats.decoding = (stats.decoding ?? 0) + 1;
          stats.peakDecode = Math.max(stats.peakDecode ?? 0, stats.decoding);
          return super.decodeAudioData(...args).finally(() => {
            stats.decoding--;
          });
        }
      };
    });
    const act = (sel) =>
      touch ? p.locator(sel).tap() : p.locator(sel).click();
    const starts = () => p.evaluate(() => globalThis.probe.starts);
    const silence = () => p.waitForFunction(() => globalThis.probe.live === 0);
    const wait = (n) =>
      p.waitForFunction((k) => globalThis.probe.starts.length === k, n);
    const settled = () =>
      p.waitForFunction(() =>
        document.querySelector("#status").textContent.startsWith("Prêt"),
      );
    const fits = async (label) => {
      const bad = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,header,.intro,.versions,.note,.listen,.legend,.chart,.views,details[open],table,footer",
          ),
        ]
          .filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.className || e.tagName, e.scrollWidth, e.clientWidth]),
      );
      assert.deepEqual(bad, [], `${width} · ${label} · ${JSON.stringify(bad)}`);
    };
    const aligned = async () => {
      const error = await p.evaluate(() => {
        const probe = document.querySelector("#probe");
        const rect = probe.getBoundingClientRect();
        const line = document
          .querySelector("#figure g line")
          .getBoundingClientRect();
        return Math.abs(
          line.x -
            rect.x -
            (rect.width * Number(probe.value)) / Number(probe.max),
        );
      });
      assert.ok(error < 1, `${width} · écart sonde ${error}px`);
    };
    await p.goto(`${origin}?note=Do4&version=B&vue=attaque&autre=C4-flac`);
    await p.waitForSelector("#notes .current");
    await p.evaluate(() => document.fonts.ready);
    assert.deepEqual(requests, []);
    assert.equal(await p.evaluate(() => globalThis.probe.contexts.length), 0);
    assert.equal(await p.locator("#active").textContent(), "Do4 B");
    await fits("ouverture");
    await act("[data-view=timbre]");
    await act("[data-view=decroissance]");
    await act("[data-view=attaque]");
    const range = p.locator("#probe");
    const initial = await range.inputValue();
    await range.focus();
    await p.keyboard.press("ArrowRight");
    assert.equal(Number(await range.inputValue()), Number(initial) + 1);
    await range.scrollIntoViewIfNeeded();
    const rect = await range.boundingBox();
    const pos = {
      x: Math.round(rect.width * 0.75),
      y: Math.round(rect.height / 2),
    };
    if (touch) await range.tap({ position: pos });
    else await range.click({ position: pos });
    assert.ok(Math.abs(Number(await range.inputValue()) - 112.5) < 2);
    await aligned();
    assert.equal(requests.length, 0);
    await act("[data-view=decroissance]");
    if (!touch) {
      await p.locator("[data-key=C4]").focus();
      await p.keyboard.press("Enter");
    } else await act("[data-key=C4]");
    await wait(1);
    assert.deepEqual(requests, ["C4v8.m4a"]);
    const marker = p.locator(".playhead[visibility=visible]");
    if (width <= 390) {
      await p.waitForTimeout(100);
      assert.equal(await marker.count(), 0);
    } else await marker.first().waitFor({ state: "visible" });
    if (touch) await act("#stop");
    else await p.keyboard.press("Escape");
    await silence();
    await act("#second");
    await wait(2);
    assert.equal(requests.at(-1), "C4v8.flac");
    await act("#second");
    await silence();
    await act("[data-kind=mp3]");
    await fits("témoin");
    assert.ok(await p.locator("#all").isDisabled());
    await act("#solo");
    await wait(3);
    assert.equal(requests.at(-1), "C4.mp3");
    await act("[data-kind=flac]");
    await silence();
    await act("#prepare");
    await settled();
    assert.equal((await starts()).length, 3);
    assert.equal(requests.length, 6);
    await act("#all");
    await wait(7);
    const four = (await starts()).slice(-4);
    assert.equal(new Set(four.map((a) => a[0])).size, 1);
    assert.ok(four.every((a) => a[1] === 1));
    assert.deepEqual(
      four.map((a) => a[2]),
      ["A0", "C3", "C4", "A5"].map((k) => results[`${k}-flac`].frames),
    );
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await silence();
    await act("nav a[href='#mesures']");
    await p.waitForSelector("#mesures[open] table");
    await fits("mesures");
    await act("#release");
    assert.match(await p.locator("#usage").textContent(), /^0 en mémoire/);
    await act("nav a[href='#sources']");
    await fits("sources");
    if (touch) {
      await p.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      await fits("texte à 200 %");
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await aligned();
    }
    if (!touch) {
      await p.route("**/prises/A0v8.flac", async (r) => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        await r.continue().catch(() => {});
      });
      await act("[data-key=A0]");
      await act("#stop");
      await p.waitForTimeout(300);
      assert.equal((await starts()).length, 7);
      await p.unrouteAll({ behavior: "wait" });
      await p.route("**/prises/C3v8.flac", (r) => r.abort(), { times: 1 });
      await act("[data-key=C3]");
      await p.waitForSelector("#status.error");
      assert.equal((await starts()).length, 7);
      await act("[data-key=C3]");
      await wait(8);
      await p.locator("#level").focus();
      await p.keyboard.press("Home");
      await silence();
      await act("[data-key=C3]");
      assert.equal((await starts()).length, 8);
      await p.locator("#level").focus();
      await p.keyboard.press("End");
      await act("#prepare");
      await settled();
      const n = requests.length;
      await p.evaluate(async () => {
        const click = (sel) => document.querySelector(sel).click();
        const tick = () => new Promise((r) => setTimeout(r, 25));
        for (let i = 0; i < 30; i++) {
          click("#all");
          await tick();
          click("#stop");
          await tick();
        }
      });
      await wait(128);
      await silence();
      assert.equal(requests.length, n);
      assert.equal(await p.evaluate(() => globalThis.probe.contexts.length), 1);
      // Annuler un décodage déjà parti. Son résultat tardif doit être ignoré.
      await act("#release");
      await p.evaluate(() => {
        globalThis.probe.holdDecode = true;
      });
      await act("[data-key=C4]");
      await p.waitForFunction(() => !!globalThis.probe.allowDecode);
      await act("#stop");
      await p.evaluate(() => globalThis.probe.allowDecode());
      await p.waitForTimeout(60);
      assert.equal((await starts()).length, 128);
      assert.match(await p.locator("#usage").textContent(), /^0 en mémoire/);
      // Vérifier message et nouvelle tentative quand le navigateur refuse le codec.
      await p.evaluate(() => {
        globalThis.probe.failDecode = true;
      });
      await act("[data-key=A5]");
      await p.waitForSelector("#status.error");
      assert.match(
        await p.locator("#status").textContent(),
        /Format non décodé/,
      );
      assert.equal((await starts()).length, 128);
      await act("[data-key=A5]");
      await wait(129);
      await p.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
        Reflect.deleteProperty(document, "hidden");
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await silence();
      await p.waitForTimeout(100);
      assert.equal((await starts()).length, 129);
      assert.equal(await marker.count(), 0);
      await act("[data-key=A5]");
      await wait(130);
      await p.evaluate(() =>
        globalThis.probe.contexts[0].dispatchEvent(new Event("sinkchange")),
      );
      await silence();
      await p.evaluate(() => globalThis.probe.contexts[0].close());
      await act("[data-key=A5]");
      await wait(131);
      await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
      await silence();
      assert.equal(await p.evaluate(() => globalThis.probe.contexts.length), 2);
      assert.equal((await starts()).length, 131);
      assert.ok(
        await p.evaluate(() =>
          globalThis.probe.starts.every((a) => a[1] === 1),
        ),
      );
      await act("#release");
      const from = requests.length;
      for (const kind of ["flac", "m4a", "mp3"]) {
        await act(`[data-kind=${kind}]`);
        await act("#prepare");
        await settled();
      }
      assert.equal((await starts()).length, 131);
      assert.equal(requests.length - from, 9);
      assert.equal(new Set(requests.slice(from)).size, 9);
      assert.equal(await p.locator("tr.loaded").count(), 9);
      assert.match(
        await p.locator("#usage").textContent(),
        /^9 en mémoire · 55,54 Mio$/,
      );
      const peak = await p.evaluate(() => globalThis.probe.peakDecode);
      assert.ok(peak >= 1 && peak <= 2);
      await act("#release");
      assert.equal(await p.locator("tr.loaded").count(), 0);
      assert.equal(await p.evaluate(() => globalThis.probe.decoding), 0);
      console.info(
        "9 tampons · 55,54 Mio puis zéro, décodages simultanés au maximum",
        peak,
      );
      console.info(
        "Arrêt pendant le décodage, refus suivi d’une reprise, masquage, sortie simulée, fermeture et réactivation manuelle contrôlés.",
      );
      console.info(
        "30 cycles à quatre voix, un seul contexte, aucune requête supplémentaire ni voix résiduelle.",
      );
    }
    console.info(
      width +
        " × " +
        height +
        " · " +
        (touch ? "tactile simulé" : "clavier") +
        " · navigation, commandes, mémoire, arrêt vérifiés",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  const done = once(server, "close");
  server.close();
  server.closeAllConnections();
  await done;
}
