// Analyse locale et sans lecture. Les tampons ne quittent pas la page isolée.
import { readFileSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";
import { catalogueId, entries, report, verified } from "./files.mjs";

for (const e of entries) verified(e);
const browser = await launch();
try {
  const page = await browser.newPage({ offline: true });
  await page.setContent('<input type="file" multiple>');
  await page.setInputFiles(
    "input",
    entries.map((e) => e.path),
  );
  const moduleSource = readFileSync(
    new URL("./signal.mjs", import.meta.url),
    "utf8",
  );
  const { data: results, stress } = await page.evaluate(
    async ({ source, items }) => {
      const { analyse, relative } = await import(
        URL.createObjectURL(new Blob([source], { type: "text/javascript" }))
      );
      const files = [...document.querySelector("input").files];
      const decoder = new OfflineAudioContext(2, 1, 48000);
      const data = {};
      let original;
      const sets = { flac: [], m4a: [] };
      for (const t of items) {
        const file = files.find((v) => v.name === t.filename);
        const bytes = await file.arrayBuffer();
        const start = performance.now();
        const buffer = await decoder.decodeAudioData(bytes);
        const elapsed = performance.now() - start;
        if (sets[t.kind]) sets[t.kind].push(buffer);
        const stats = analyse(buffer, t.midi);
        if (t.kind === "flac") original = buffer;
        if (t.kind === "m4a") {
          stats.relative = relative(original, buffer);
          stats.rightRelative = relative(original, buffer, 1);
        }
        data[t.id] = { ...stats, decodeMs: Math.round(elapsed * 10) / 10 };
      }
      // Banc muet uniquement. Au-delà de quatre, dupliquer les quatre mêmes
      // tampons à gain compensé. Aucun graphe du comparateur ne dépasse quatre voix.
      const stress = {};
      for (const [kind, buffers] of Object.entries(sets)) {
        const counts = {};
        let reference;
        for (const n of [1, 2, 4, 8, 16, 32]) {
          const frames = 12000;
          const ctx = new OfflineAudioContext(2, frames, 48000);
          const gain = ctx.createGain();
          gain.gain.value = 0.6 * Math.min(1, 4 / n);
          gain.connect(ctx.destination);
          for (let index = 0; index < n; index++) {
            const voice = ctx.createBufferSource();
            voice.buffer = buffers[index % 4];
            voice.connect(gain);
            voice.start(0);
          }
          const rendered = await ctx.startRendering();
          let delta = 0,
            peak = 0;
          for (let ch = 0; ch < 2; ch++) {
            const data = rendered.getChannelData(ch);
            const ref = reference?.getChannelData(ch);
            const originals = buffers
              .slice(0, Math.min(n, 4))
              .map((b) => b.getChannelData(ch));
            for (let i = 0; i < frames; i++) {
              let expected = 0;
              if (ref) expected = ref[i];
              else
                for (const channel of originals) expected += 0.6 * channel[i];
              delta = Math.max(delta, Math.abs(data[i] - expected));
              peak = Math.max(peak, Math.abs(data[i]));
            }
          }
          counts[n] = { peak: 20 * Math.log10(peak), delta };
          if (n === 4) reference = rendered;
        }
        stress[kind] = counts;
      }
      return { data, stress };
    },
    {
      source: moduleSource,
      items: entries.map(({ id, midi, filename, kind }) => ({
        id,
        midi,
        filename,
        kind,
      })),
    },
  );
  const summary = {
    catalogueId,
    engine: `Chrome ${browser.version()}`,
    results,
    stress,
  };
  for (const [id, { attack, decay, band, peaks, ...r }] of Object.entries(
    results,
  ))
    console.info(
      id,
      r.frames,
      r.onset45,
      r.onset35,
      r.peakAt,
      r.drop,
      r.peak,
      r.near?.hz,
      peaks[0].hz,
      r.relative ?? "",
    );
  writeFileSync(report, `${JSON.stringify(summary)}\n`, { mode: 0o600 });
} finally {
  await browser.close();
}
