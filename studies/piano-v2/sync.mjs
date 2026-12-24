import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import {
  destination,
  devices,
  home,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
  stats,
} from "./browser.mjs";

const dir = await destination();
const layout = process.env.PIANO_LAYOUT || "desktop",
  device = devices[layout];
const browser = await launch();
const errors = [],
  series = [];
const config = (
  process.env.PIANO_RUNS ||
  "ensemble:real:4,clavier:real:3,action:real:6,action:slow:3,ghost:real:3,escape:slow:2,coupe:real:4,coupe:slow:2"
).split(",");
const fields = [
  "startDelay",
  "strike",
  "strikeError",
  "strikeToAttack",
  "strikeToDraw",
  "strikeToBuffer",
  "bufferToOnset",
  "drawToPcm",
  "seatDelay",
  "seatToRelease",
  "releaseToStop",
  "cycle",
  "peak",
  "fps",
  "p95",
];
let meta = null,
  groups = {};
try {
  const page = await pageFor(browser, device, errors);
  await page.addInitScript(meters);
  await navigate(page, "vitesse=reel");
  const gpu = await renderer(page);
  const files = new Set();
  page.on("response", (response) => {
    if (/\.mp3$/.test(response.url()))
      files.add(response.url().split("/").at(-1));
  });
  await page.evaluate(() => {
    const a = window.pianoVisit,
      m = window.mix;
    m.frames = [];
    m.plots = [];
    const update = () => {
      if (!m.id) return;
      const svg = document.querySelector("svg.engraving");
      if (!svg) return;
      m.plots.push({
        ...m.stamp(),
        id: m.id,
        p: a.clock.p,
        active: document.querySelector(".stops [aria-pressed=true]")?.dataset
          .at,
        phase: svg.dataset.phase,
        gap: Number(svg.dataset.gap),
        lift: Number(svg.dataset.lift),
      });
    };
    const monitor = new MutationObserver(update);
    monitor.observe(document.querySelector("main"), {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-angle", "data-lift", "data-phase"],
    });
    a.clock.trace = (record) =>
      m.events.push({ ...m.stamp(), ...record, id: m.id });
    a.api.rendered = (at) => {
      if (!m.id) return;
      const t = a.clock;
      m.frames.push({
        ...m.stamp(),
        at,
        p: t.p,
        gap: t.pose.gap,
        lift: t.pose.lifter,
        id: m.id,
        state: t.state,
      });
    };
    document
      .querySelector(".play")
      .addEventListener(
        "click",
        () => m.events.push({ id: m.id, type: "click", ...m.stamp() }),
        true,
      );
  });
  for (const spec of config) {
    const [view, rate, n] = spec.split(":");
    await page.evaluate(
      ({ view, rate }) => {
        const a = window.pianoVisit;
        a.clock.reset();
        const observe = ["ensemble", "clavier"].includes(view);
        a.toggle(observe ? "observer" : "comprendre");
        if (observe)
          a.patch({
            angle: "ensemble",
            macro: view === "clavier",
            piece: "keys",
          });
        else
          a.read(
            view === "escape" ? "detail" : view,
            view === "escape" ? "escape" : null,
          );
        a.clock.setRate(rate);
      },
      { view, rate },
    );
    await settle(page);
    const initial = series.length;
    for (let j = 0; j < Number(n); j++) {
      const id = initial + j + 1;
      await page.evaluate((id) => window.mix.arm(id), id);
      if (device.touch) await page.locator("button.play").tap();
      else await page.locator("button.play").click();
      await page.waitForFunction(
        () => window.pianoVisit.clock.p === 1 && !window.pianoVisit.clock.live,
        null,
        { timeout: 15000 },
      );
      await settle(page);
      await page.waitForTimeout(Number(process.env.PIANO_QUIET || 1160));
      const result = await page.evaluate((id) => {
        const m = window.mix;
        const group = (items) => items.filter((s) => s.id === id);
        m.arm(0);
        return {
          events: group(m.events),
          samples: group(m.samples),
          frames: group(m.frames),
          plots: group(m.plots),
          faults: m.faults,
          pitch: m.pitch(),
          stamp: m.stamp(),
          contexts: m.contexts.map(({ base, output, sr, ready }) => ({
            base,
            output,
            sr,
            ready,
          })),
        };
      }, id);
      const { events, samples, frames } = result;
      await save(dir, `run-${id}.json`, { view, rate, id, ...result });
      const event = (type) => events.find((e) => e.type === type);
      const { at: begin } = event("start"),
        hit = event("strike"),
        source = event("source"),
        stop = event("stop"),
        seat = event("seated");
      assert.deepEqual(result.faults, []);
      const draw = frames.find((f) => f.p === 0.44);
      const audio = samples.find((f) => f.onset !== undefined);
      const tail = samples
        .filter((f) => f.time >= seat.time + 0.61 && f.rms)
        .map((f) => f.rms);
      const last = frames.findIndex((f) => f.p === 1);
      const frameTimes = frames
        .slice(
          frames.findIndex((f) => f.at >= begin),
          last + 1,
        )
        .map((f) => f.at);
      const interval = stats(
        frameTimes.slice(1).map((t, i) => t - frameTimes[i]),
      );
      if (!draw || !audio || !source || !stop)
        throw Error(
          `Missing ${JSON.stringify({ draw, audio, source, stop, events, samples: samples.length, frames: frames.length })}`,
        );
      const paper = result.plots.find(
        (o) => o.p === 0.44 && o.phase === "frappe",
      );
      const seated = result.plots.find(
        (o) => Math.abs(o.p - seat.p) < 1e-8 && o.phase === "relachement",
      );
      if (!["ensemble", "clavier"].includes(view)) {
        assert(
          paper &&
            paper.active === "frappe" &&
            Math.abs(paper.gap) < 0.001 &&
            paper.lift > 0,
          "Impact in the diagram",
        );
        assert(
          seated && seated.active === "relachement" && seated.lift === 0,
          "Damper landing in the diagram",
        );
        assert(
          result.plots.every((o) => o.active === o.phase),
          "Diagram and rail disagree",
        );
      }
      const row = {
        drawToPaper: paper ? paper.at - draw.at : null,
        paperToPcm: paper ? (audio.onset - paper.time) * 1000 : null,
        view,
        rate,
        id,
        cold: id === 1,
        startDelay: begin - event("click").at,
        strike: hit.at - begin,
        strikeError: hit.at - begin - (rate === "real" ? 86 : 1940),
        strikeToAttack: event("attack").at - hit.at,
        strikeToDraw: draw.at - hit.at,
        strikeToBuffer: source.at - hit.at,
        bufferToOnset: (audio.onset - source.when) * 1e3,
        drawToPcm: (audio.onset - draw.time) * 1e3,
        seatPhase: seat.p,
        seatDelay: seat.at - begin,
        seatToRelease: event("release").at - seat.at,
        releaseToStop: stop.at - event("release").at,
        cycle: event("end").at - begin,
        peak: Math.max(...samples.map((s) => s.peak || 0)),
        tail: tail.length ? stats(tail).median : null,
        fps: 1e3 / interval.mean,
        p95: interval.p95,
        interval,
        pitch: result.pitch,
        bufferDuration: source.duration,
        rateSample: source.rate,
        contexts: result.contexts,
      };
      console.log(
        id,
        view,
        rate,
        fields.map((k) => +row[k].toFixed(2)).join(" "),
      );
      for (const type of [
        "click",
        "start",
        "strike",
        "attack",
        "seated",
        "release",
        "source",
        "stop",
        "end",
      ])
        assert.equal(
          events.filter((e) => e.type === type).length,
          1,
          `Expected one ${type}`,
        );
      assert.equal(
        draw.lift > 0 && Math.abs(draw.gap) < 0.001,
        true,
        "No contact",
      );
      assert.equal(source.rate, 1);
      assert.ok(row.peak > 0.001, "Inaudible sample");
      assert.ok(row.pitch?.hz > 256 && row.pitch.hz < 267, "Unusual pitch");
      assert.ok((row.tail ?? 0) < row.peak * 0.12, "Audio failed to decay");
      assert.equal(files.has("C4.mp3"), true);
      series.push(row);
    }
    const rows = series.slice(initial).filter((s) => !s.cold);
    if (rows.length)
      groups[`${view}-${rate}`] = Object.fromEntries(
        fields.map((k) => [k, stats(rows.map((v) => v[k]))]),
      );
  }
  meta = {
    home,
    layout,
    device,
    gpu,
    browser: browser.version(),
    files: [...files].sort(),
    config,
  };
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "summary.json", { meta, series, groups, errors });
  await browser.close();
}
