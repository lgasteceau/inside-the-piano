// Essai synthétique, local, sortie muette. Aucun enregistrement de l'utilisateur.
import assert from "node:assert/strict";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "./browser.mjs";
import { catalogueId, lab } from "./files.mjs";
import { serve } from "./serve.mjs";

const { server, origin } = await serve(0, { httpCache: true });
const browser = await launch();
const rows = [];
const network = process.argv.includes("--reseau");
const stats = (a) => {
  const v = a.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const median =
    (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
  return [v.length, median, v[Math.ceil(v.length * 0.95) - 1], v.at(-1)].map(
    (n) => Math.round(n * 10) / 10,
  );
};
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 820 },
    reducedMotion: "reduce",
  });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Network.enable");
  await p.goto(origin);
  await p.locator("#level").press("ArrowLeft");
  await p.evaluate(async () => {
    const { Player, estimate } = await import("/player.mjs");
    const data = await (await fetch("/mesures.json")).json();
    const items = new Map();
    for (const n of data.notes)
      for (const kind of ["flac", "m4a"]) {
        const id = `${n.key}-${kind}`;
        items.set(id, { ...n[kind], analysis: data.results[id] });
      }
    const main = new Player(items, () => {});
    const ctx = main.context();
    await ctx.resume();
    const sleep = (t) => new Promise((r) => setTimeout(r, t));
    await sleep(120);
    globalThis.trial = async (id, mode, fresh) => {
      const bank = fresh ? new Player(items, () => {}) : main;
      if (fresh && !/^(?:2|10)M$/.test(mode)) throw Error("Profil inconnu");
      if (mode !== "chaud") bank.release();
      if (mode === "chaud" && !bank.cache.has(id))
        await bank.request([id], false);
      const entry = items.get(id);
      performance.clearResourceTimings();
      const request = performance.now();
      await bank.request([id]);
      if (!bank.last || bank.error || bank.voices.size !== 1)
        throw Error(bank.error || "Lecture avortée");
      const { prepared, when } = bank.last;
      const offset = entry.analysis.onset45;
      await sleep(54);
      const output = estimate(bank.ctx, when, request, offset);
      const relative = performance
        .getEntriesByName(`${location.origin}/prises/${entry.file}`)
        .at(-1);
      const { decode, transfer, pcm } = bank.loads.get(id);
      const result = {
        id,
        mode,
        prepared,
        decode: mode === "chaud" ? 0 : decode,
        transfer: mode === "chaud" ? 0 : transfer,
        pcm,
        output,
        resource: relative?.transferSize ?? null,
      };
      bank.stop();
      if (fresh) await bank.ctx.close();
      return result;
    };
    globalThis.group = async (kind) => {
      const bank = main;
      bank.release();
      const ids = ["A0", "C3", "C4", "A5"].map((k) => `${k}-${kind}`);
      await bank.request(ids);
      if (bank.voices.size !== 4) throw Error("Quadruple incomplet");
      const t = bank.last.prepared;
      const max = Math.max(...ids.map((id) => bank.cache.get(id).length));
      const channels = ids.map((id) => bank.cache.get(id));
      let peak = 0;
      for (let i = 0; i < 2; i++) {
        const [a, b, c, d] = channels.map((f) => f.getChannelData(i));
        for (let j = 0; j < max; j++)
          peak = Math.max(
            peak,
            Math.abs((a[j] ?? 0) + (b[j] ?? 0) + (c[j] ?? 0) + (d[j] ?? 0)),
          );
      }
      const result = {
        ms: t,
        bytes: bank.bytes,
        peak: 20 * Math.log10(0.6 * peak),
      };
      await sleep(90);
      bank.stop();
      return result;
    };
    globalThis.contextInfo = () => ({
      rate: ctx.sampleRate,
      base: ctx.baseLatency,
      output: ctx.outputLatency,
    });
  });
  const result = {
    catalogueId,
    engine: browser.version(),
    context: await p.evaluate(() => globalThis.contextInfo()),
    totals: {},
    groups: {},
    rows,
  };
  const trial = async (id, mode) =>
    await p.evaluate(
      ([i, m, fresh]) => globalThis.trial(i, m, fresh),
      [id, mode, network],
    );
  const keys = ["A0", "C3", "C4", "A5"];
  if (!network) {
    for (const mode of ["froid", "cache", "chaud"]) {
      await cdp.send("Network.setCacheDisabled", {
        cacheDisabled: mode === "froid",
      });
      if (mode === "cache")
        for (const key of keys)
          for (const ext of ["flac", "m4a"])
            await trial(`${key}-${ext}`, "amorce");
      for (let i = 0; i < 10; i++)
        for (const key of keys) {
          const order = i % 2 === 0 ? ["flac", "m4a"] : ["m4a", "flac"];
          for (const ext of order)
            rows.push(await trial(`${key}-${ext}`, mode));
        }
      for (const ext of ["flac", "m4a"]) {
        const subset = rows.filter(
          (r) => r.mode === mode && r.id.endsWith(ext),
        );
        assert.equal(subset.length, 40);
        assert.ok(
          subset.every((r) =>
            mode === "chaud"
              ? r.resource === null
              : mode === "cache"
                ? r.resource === 0
                : r.resource > 0,
          ),
        );
        const times = Object.fromEntries(
          ["prepared", "transfer", "decode", "output"].map((k) => [
            k,
            stats(subset.map((r) => r[k])),
          ]),
        );
        result.totals[`${mode}-${ext}`] = times;
        console.log(mode, ext, JSON.stringify(times));
      }
    }
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    for (const kind of ["flac", "m4a"])
      result.groups[kind] = await p.evaluate((k) => globalThis.group(k), kind);
  } else {
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    for (let n = 0; n < 10; n++) {
      for (const speed of n % 2 === 0 ? [10, 2] : [2, 10]) {
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 60,
          downloadThroughput: (speed * 1e6) / 8,
          uploadThroughput: (speed * 1e6) / 8,
        });
        for (const key of n % 2 === 0 ? keys : keys.toReversed())
          rows.push(await trial(`${key}-m4a`, `${speed}M`));
      }
    }
    for (const speed of [10, 2]) {
      const mode = `${speed}M`;
      const subset = rows.filter((r) => r.mode === mode);
      assert.equal(subset.length, 40);
      assert.ok(subset.every((r) => r.resource > 0));
      const data = Object.fromEntries(
        ["prepared", "transfer", "decode", "output"].map((k) => [
          k,
          stats(subset.map((r) => r[k])),
        ]),
      );
      result.totals[mode] = data;
      console.log(
        "AAC · premier contexte par essai",
        mode,
        JSON.stringify(data),
      );
    }
  }
  console.info(result.context, result.groups);
  writeFileSync(
    join(lab, network ? "reseau.json" : "banc.json"),
    `${JSON.stringify(result, null, 2)}\n`,
    { mode: 0o600 },
  );
} finally {
  await browser.close();
  const done = once(server, "close");
  server.close();
  server.closeAllConnections();
  await done;
}
