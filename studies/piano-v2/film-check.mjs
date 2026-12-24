import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { destination, home, launch, save } from "./browser.mjs";

// This reader covers our own Chrome MediaRecorder output only. AudioBuffer
// starts with the first Opus packet. In the file, that packet may start tens
// of milliseconds after the first video frame. Read both track timestamps
// before comparing a decoded transient to a transferred screen image.
function blockTimes(bytes) {
  let index = 0;
  let base = 0;
  const audio = [],
    video = [];
  function integer(id = false) {
    const n = Math.clz32(bytes[index]) - 23;
    assert(n >= 1 && n <= 8 && index + n <= bytes.length);
    let value = bytes[index++] & (id ? 255 : 255 >> n);
    for (let i = 1; i < n; i++) value = value * 256 + bytes[index++];
    return value;
  }
  while (index < bytes.length) {
    const id = integer(true),
      size = integer();
    if (id === 0x18538067 || id === 0x1f43b675) continue;
    assert(Number.isSafeInteger(size) && index + size <= bytes.length);
    if (id === 0x1549a966) {
      const scale = bytes.subarray(index, index + size);
      assert(
        scale.includes(Buffer.from([0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40])),
        "Expected millisecond timestamps",
      );
    }
    if (id === 0xe7) base = bytes.readUIntBE(index, size);
    if (id === 0xa3) {
      const track = bytes[index] & 127;
      assert(track === 1 || track === 2);
      assert.equal(bytes[index + 3] & 6, 0, "Unexpected laced block");
      const time = base + bytes.readInt16BE(index + 1);
      (track === 1 ? video : audio).push(time);
    }
    index += size;
  }
  assert(video.length && audio.length);
  return { audio, video };
}

const root = await destination();
const film = process.env.PIANO_FILM_DIR;
const record = JSON.parse(await readFile(join(film, "report.json")));
const blocks = blockTimes(await readFile(join(film, "geste.webm")));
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
      step = Math.round(buffer.sampleRate * 0.001);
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
    ...record.chapters.map(({ t }, i) => {
      const end = record.chapters[i + 1]?.t ?? record.duration;
      return (t + 0.52 * (end - t)) / 1000;
    }),
    ...record.events
      .filter((e) => e.type === "attack")
      .map(({ t }) => (t + 100) / 1000),
  ].sort((a, b) => a - b);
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
  // The recorder emits constant-duration audio packets. Verify that
  // assumption rather than stretching decoded PCM to the movie duration.
  const packet = (audio.duration * 1000) / blocks.audio.length;
  assert(
    blocks.audio.every(
      (ms, i) => Math.abs(ms - blocks.audio[0] - i * packet) < 10,
    ),
  );
  const signals = audio.peaks.map(({ at }) => {
    const i = Math.floor((at * 1000) / packet);
    return blocks.audio[i] + (at * 1000 - i * packet);
  });
  const drift = signals.map(
    (time, i) => time - record.events.filter((e) => e.type === "attack")[i]?.t,
  );
  const firstFrame = record.events
    .filter((e) => e.type === "attack")
    .map(({ t }, i) => {
      const show = record.frames.find(([, , captured]) => captured >= t);
      assert(show);
      const frame = blocks.video.find((ms) => ms >= show[0]);
      assert(Number.isFinite(frame));
      return {
        id: show[1],
        transfer: show[0] - t,
        frame,
        signal: signals[i],
        signalFromFrame: signals[i] - frame,
      };
    });
  const report = Object.fromEntries(
    samples.map((_, i) => [`t${i}`, { size: audio.size }]),
  );
  console.log({ video, audio, drift });
  await save(root, "report.json", {
    audio,
    video,
    offset: record.delayMs,
    timestamps: {
      firstAudio: blocks.audio[0],
      firstVideo: blocks.video[0],
      packet,
      packets: blocks.audio.length,
      frames: blocks.video.length,
    },
    drift,
    firstFrame,
    samples,
    report,
  });
  assert.equal(audio.peaks.length, 5);
  assert(drift.every((x) => Math.abs(x) < 160));
  assert.deepEqual(audio.size, [1440, 900]);
  assert(Math.abs(video.duration - record.duration / 1000) < 0.31);
} finally {
  await browser.close();
}
