import assert from "node:assert/strict";
import {
  destination,
  devices,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
  stats,
} from "./browser.mjs";
import { meters } from "./sound-probe.mjs";

const dir = await destination();
const layout = process.env.KEY_LAYOUT || "desktop",
  device = devices[layout];
const browser = await launch();
const errors = [],
  series = [];
const config = (
  process.env.KEY_RUNS ||
  "action:real:7,action:slow:3,ghost:real:3,clavier:real:3,escape:slow:2,ensemble:real:3"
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
  await navigate(page, "vitesse=reel&vue=action");
  const gpu = await renderer(page);
  const files = new Set();
  page.on("response", (response) => {
    if (/\.mp3$/.test(response.url()))
      files.add(response.url().split("/").at(-1));
  });
  await page.evaluate(() => {
    const a = window.keyStudy,
      m = window.mix;
    m.frames = [];
    a.clock.trace = (record) =>
      m.events.push({ ...m.stamp(), ...record, id: m.id });
    a.rendered = (at) => {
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
        const a = window.keyStudy;
        a.clock.reset();
        a.change(view);
        a.clock.setRate(rate);
      },
      { view, rate },
    );
    await settle(page);
    const initial = series.length;
    for (let j = 0; j < Number(n); j++) {
      const id = initial + j + 1;
      await page.evaluate((id) => window.mix.arm(id), id);
      await page.locator("button.play").click();
      await page.waitForFunction(
        () => window.keyStudy.clock.p === 1 && !window.keyStudy.clock.live,
        null,
        { timeout: 15000 },
      );
      await settle(page);
      await page.waitForTimeout(Number(process.env.KEY_QUIET || 1160));
      const result = await page.evaluate((id) => {
        const m = window.mix;
        const group = (items) => items.filter((s) => s.id === id);
        m.arm(0);
        return {
          events: group(m.events),
          samples: group(m.samples),
          frames: group(m.frames),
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
      const row = {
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
