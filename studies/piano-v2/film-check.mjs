import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { destination, home, launch, save } from "./browser.mjs";

const root = await destination();
const film = process.env.PIANO_FILM_DIR;
const record = JSON.parse(await readFile(join(film, "report.json")));
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.route("**/*", (route) => {
    if (route.request().url() === `${home}geste.webm`)
      return route.fulfill({
        path: join(film, "geste.webm"),
        contentType: "video/webm",
      });
    return route.fulfill({
      contentType: "text/html",
      body: "<style>body{margin:0}video{display:block;width:100%}</style><video playsinline muted></video>",
    });
  });
  await page.goto(home);
  const audio = await page.evaluate(async () => {
    const bytes = await (await fetch("/geste.webm")).arrayBuffer();
    const file = URL.createObjectURL(new Blob([bytes], { type: "video/webm" }));
    const video = document.querySelector("video");
    video.src = file;
    video.muted = true;
    video.playbackRate = 1;
    const buffer = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(
      bytes,
    );
    const signal = buffer.getChannelData(0);
    const peaks = [],
      step = Math.round(buffer.sampleRate * 0.01);
    let last = -500;
    for (let i = 0; i < signal.length; i += step) {
      let p = 0;
      for (const x of signal.subarray(i, i + step))
        p = Math.max(p, Math.abs(x));
      if (p < 0.012) continue;
      const time = i / buffer.sampleRate;
      if (time - last > 1.3) peaks.push({ at: time, peak: p });
      peaks.at(-1).peak = Math.max(peaks.at(-1).peak, p);
      last = time;
    }
    await video.play();
    return {
      sr: buffer.sampleRate,
      duration: buffer.duration,
      peaks,
      size: [video.videoWidth, video.videoHeight],
    };
  });
  const anchors = [
    0.55, 2.1, 3.8, 5.1, 7.5, 9.12, 12.85, 13.93, 15.4, 17.4, 21.1, 23.1, 24.76,
  ];
  const samples = [];
  for (const [i, t] of anchors.entries()) {
    await page.waitForFunction(
      (t) => document.querySelector("video").currentTime >= t,
      t,
    );
    samples.push(
      await page.evaluate(() => document.querySelector("video").currentTime),
    );
    if (process.env.PIANO_SKIP_SHOTS !== "1")
      await page.screenshot({ path: join(root, `t${i}.png`) });
  }
  await page.waitForFunction(() => document.querySelector("video").ended);
  const video = await page.evaluate(() => {
    const v = document.querySelector("video");
    const q = v.getVideoPlaybackQuality();
    return {
      total: q.totalVideoFrames,
      dropped: q.droppedVideoFrames,
      duration: v.currentTime,
    };
  });
  const drift = audio.peaks.map(
    (p, i) =>
      p.at * 1000 - record.events.filter((e) => e.type === "attack")[i]?.t,
  );
  const report = Object.fromEntries(
    samples.map((_, i) => [`t${i}`, { size: audio.size }]),
  );
  console.log({ video, audio, drift });
  await save(root, "report.json", { audio, video, drift, samples, report });
  assert.equal(audio.peaks.length, 3);
  assert(drift.every((x) => Math.abs(x) < 160));
  assert.deepEqual(audio.size, [1440, 900]);
  assert(Math.abs(video.duration - record.duration / 1000) < 0.31);
} finally {
  await browser.close();
}
